# Passwords Are on Their Way Out: A Developer's Guide to Passkeys

> Google, Apple and Microsoft are steering their users away from passwords and toward passkeys. What a passkey actually is, why it stops phishing, what changes in your database and sign-in flow, and the problems that are still unsolved.

- Author: Vibhav Yadav
- Published: 2026-11-18
- Reading time: 11 min
- Tags: Security, Passkeys, WebAuthn, Authentication
- Web page: https://vibhavy.dev/blog/passkeys-for-web-developers

Over the last few years the biggest account providers have been changing their
defaults one at a time. In May 2022, Apple, Google and Microsoft announced
joint support for the FIDO standard for passwordless sign-in. In October 2023,
Google made passkeys the default sign-in option for personal Google accounts.
In May 2025, Microsoft said new Microsoft accounts would be passwordless by
default.[^1] Password managers such as 1Password and Bitwarden now store
passkeys alongside passwords, and phones prompt people to create one after they
sign in.

For people who build web apps, this changes what users expect. Someone who
signs in to their email and their bank with a fingerprint will start to find a
password box on a small app slower and less safe than everything else they use.
I wanted to understand what adding passkeys to an app actually involves, so
this post goes through it from the protocol down to the database. I haven't
shipped passkeys in my own projects yet, and where I mention Jottr below, it's
to describe how I'd add them there.

## What a passkey is

A passkey is a key pair. When you create one for a site, your device generates
a private key and a public key. The private key stays on the device, or in the
device's password manager, and is never sent anywhere. The site stores the
public key.

Signing in is a challenge and a response. The server sends a random challenge,
the device signs it with the private key after you unlock it with a
fingerprint, face or PIN, and the server checks the signature against the
public key it stored. If the signature checks out, the person holding the
device is the person who registered.

The standards behind this are WebAuthn, a W3C specification that defines the
browser API, and CTAP, the FIDO Alliance protocol that lets a browser talk to
an authenticator such as a phone or a hardware key.[^2] "Passkey" is the
friendlier name the industry settled on for a WebAuthn credential that a user
can find and use without typing a username first.

There are two kinds, and the difference matters later:

| Kind                  | Where the private key lives                         | If the device is lost                 |
| --------------------- | --------------------------------------------------- | ------------------------------------- |
| Synced passkey        | A password manager that syncs it across devices     | Still on the user's other devices     |
| Device-bound passkey  | One device only, such as a hardware security key    | Gone, along with the ability to sign in |

Most consumer passkeys are synced. iCloud Keychain, Google Password Manager and
third-party password managers all sync them, which is why losing a phone
doesn't lock most people out.

## Why phishing stops working

Phishing resistance is the main reason the large providers are pushing
passkeys. A passkey is tied to the domain it was created for, and the browser
enforces that.

When a site asks for a signature, the browser includes the page's origin in
the data that gets signed, and it only offers passkeys whose relying party ID
matches the current domain. A phishing page at a look-alike domain can copy
every pixel of your login screen, but the browser won't show it any of the
user's passkeys for your site, so there's nothing to steal and nothing for the
user to type in by mistake. A password, by contrast, works on any page it's
typed into, and a one-time SMS code can be relayed by an attacker in real time.

The database side improves too. A table of passkeys holds public keys, which
are meant to be public. If it leaks, an attacker learns which accounts use
passkeys and nothing they can sign in with, so there's no equivalent of
cracking password hashes offline.

## What changes in the database

Users keep their row in the `users` table. Passkeys go in a table of their own,
because one user will usually have several: one in iCloud Keychain, one in a
password manager on a work laptop, maybe a hardware key.

`passkeys.sql`

```sql
create table passkeys (
  id            text primary key,          -- the credential ID, base64url
  user_id       uuid not null references users (id) on delete cascade,
  public_key    bytea not null,
  counter       bigint not null default 0,
  transports    text[],                    -- 'internal', 'hybrid', 'usb', ...
  device_type   text not null,             -- 'singleDevice' or 'multiDevice'
  backed_up     boolean not null,
  name          text,                      -- "MacBook", shown in settings
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);

create index on passkeys (user_id);
```

A few of these columns are easy to get wrong.

`transports` should be stored exactly as the browser reports it and handed back
on later sign-ins. It tells the browser whether to look on the device itself,
over USB, or on a nearby phone, and leaving it out can send people to the wrong
prompt.

`device_type` and `backed_up` tell you whether the passkey is synced. A user
whose only passkey is device-bound and not backed up is one lost key away from
being locked out, so that's the account to nudge toward adding a second
passkey.

`counter` comes from the authenticator and was meant to detect cloned keys: it
should go up on every use. Synced passkeys from the big platforms usually
report zero every time, so a check that rejects a counter that didn't increase
will lock out ordinary users. Check it only when both the stored value and the
new value are above zero.

`name` is for the settings page. People need to see "MacBook (iCloud Keychain),
last used 3 days ago" to know which passkey to remove when they sell a laptop.

## Registering a passkey

Writing the WebAuthn parsing yourself means handling CBOR, COSE keys and
attestation formats, and a mistake in any of them becomes a security bug. I'd
use a maintained library. The examples below use SimpleWebAuthn, a widely used TypeScript
library with a server package and a browser package.[^3] They're written
against its recent API; check the docs for the version you install, because
some option names changed between major versions.

Registration is two round trips. The server creates options and a challenge,
the browser asks the authenticator to create a passkey, and the server verifies
the result.

`server/register.ts`

```ts
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'

const rpID = 'app.example'
const origin = 'https://app.example'

export async function startRegistration(user: User) {
  const existing = await db.passkeys.forUser(user.id)

  const options = await generateRegistrationOptions({
    rpName: 'Example',
    rpID,
    userName: user.email,
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: p.transports })),
    authenticatorSelection: {
      residentKey: 'required',        // a discoverable credential: a real passkey
      userVerification: 'preferred',
    },
  })

  await saveChallenge(user.id, options.challenge) // single use, expires in minutes
  return options
}

export async function finishRegistration(user: User, response: RegistrationResponseJSON) {
  const { verified, registrationInfo } = await verifyRegistrationResponse({
    response,
    expectedChallenge: await takeChallenge(user.id),
    expectedOrigin: origin,
    expectedRPID: rpID,
  })
  if (!verified || !registrationInfo) throw new Error('Passkey could not be verified')

  const { credential, credentialDeviceType, credentialBackedUp } = registrationInfo
  await db.passkeys.insert({
    id: credential.id,
    userId: user.id,
    publicKey: credential.publicKey,
    counter: credential.counter,
    transports: credential.transports,
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
  })
}
```

`excludeCredentials` stops a user from registering a second passkey on an
authenticator that already has one for the account. `residentKey: 'required'`
asks for a discoverable credential, which is what lets someone sign in later
without typing their email first.

The challenge has to be random, stored on the server, tied to the user's
session, used once and short-lived. `takeChallenge` reads it and deletes it in
the same step, so a captured response can't be replayed.

The browser side is small:

`client/register.ts`

```ts
import { startRegistration } from '@simplewebauthn/browser'

const optionsJSON = await fetch('/api/passkeys/register/options', { method: 'POST' })
  .then((r) => r.json())

const response = await startRegistration({ optionsJSON })

await fetch('/api/passkeys/register/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(response),
})
```

## Signing in, including from autofill

Sign-in has the same shape: options with a challenge, a signature from the
authenticator, and verification on the server.

`server/authenticate.ts`

```ts
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server'

export async function startSignIn(sessionId: string) {
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'preferred',
    // no allowCredentials: the user picks any passkey they have for this site
  })
  await saveChallenge(sessionId, options.challenge)
  return options
}

export async function finishSignIn(sessionId: string, response: AuthenticationResponseJSON) {
  const passkey = await db.passkeys.byId(response.id)
  if (!passkey) throw new Error('Unknown passkey')

  const { verified, authenticationInfo } = await verifyAuthenticationResponse({
    response,
    expectedChallenge: await takeChallenge(sessionId),
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: passkey.id,
      publicKey: passkey.publicKey,
      counter: passkey.counter,
      transports: passkey.transports,
    },
  })
  if (!verified) throw new Error('Sign-in failed')

  await db.passkeys.update(passkey.id, {
    counter: authenticationInfo.newCounter,
    lastUsedAt: new Date(),
  })
  return createSession(passkey.userId)
}
```

Leaving out `allowCredentials` is what makes this a username-less sign-in. The
browser shows the user every passkey they have for the domain, they pick one,
and the response says which credential signed. The server looks the user up
from that.

Most users meet passkeys through autofill. WebAuthn has a mode called
conditional mediation: the page starts a passkey request in the background,
and the browser offers the user's passkeys in the autofill dropdown of the
username field, next to saved passwords. Nobody has to find a "sign in with a
passkey" button.

```html
<input type="text" name="username" autocomplete="username webauthn" />
```

`client/sign-in.ts`

```ts
import { browserSupportsWebAuthnAutofill, startAuthentication } from '@simplewebauthn/browser'

if (await browserSupportsWebAuthnAutofill()) {
  const optionsJSON = await fetch('/api/passkeys/sign-in/options', { method: 'POST' })
    .then((r) => r.json())
  // resolves only when the user picks a passkey from the autofill menu
  const response = await startAuthentication({ optionsJSON, useBrowserAutofill: true })
  await fetch('/api/passkeys/sign-in/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(response),
  })
}
```

The `webauthn` token in `autocomplete` is what tells the browser to put
passkeys in that field's dropdown. The same form keeps working with a password
for anyone who doesn't have a passkey yet.

## What's still hard

Passkeys fix the sign-in step. Several problems around it are still open, and
most of the work in a real rollout is here.

Account recovery is the biggest one. If a user loses every device that holds
their passkey and has no other way in, they're locked out. Most apps fall back
to an email link, which means the account is only as safe as the user's email.
That's still a big step up from passwords, since a phishing page can no longer
collect the credential, but it's worth being clear that the recovery path is
now the easiest way in for an attacker.

Moving between ecosystems has been awkward. A passkey saved in iCloud Keychain
doesn't automatically appear on a Windows laptop. Users can sign in there by
scanning a QR code with their phone, which uses Bluetooth to check the phone is
nearby, and then create a local passkey. The FIDO Alliance has been working on
a credential exchange format so passkeys can be moved between providers, and
platform support for it has started to arrive.[^2]

Shared and borrowed computers don't fit the model well. Signing in on a
library computer means using the phone over QR code, and that works, but many
people don't know it's an option and go looking for a password field.

Support teams need new answers. "I reset my password" becomes "I lost my phone
and my laptop", and the person on the other end needs a documented,
phishing-resistant way to get that user back in.

## How I'd roll it out on an existing app

If I were adding passkeys to Jottr, I wouldn't remove the existing sign-in in
the first version. Each step below works on its
own, so it can be shipped and watched before the next one.

1. Add passkeys as an option on the account settings page, with a list of
   registered passkeys, their names and when each was last used.
2. After a successful sign-in with the old method, offer to create a passkey
   on the device the person is using right now. They're already in the middle
   of signing in, and creating the passkey takes one fingerprint tap.
3. Turn on autofill sign-in on the login form so returning users with a
   passkey never see the old flow.
4. Nudge users whose only passkey is device-bound and not backed up to add a
   second one.
5. Keep the email fallback, rate limit it, and alert the user by email
   whenever it's used, so a takeover attempt through recovery is visible.

Removing passwords entirely can wait until most active users sign in with a
passkey and the recovery flow has held up in practice. For most small apps that
point is a long way off, and offering passkeys first still removes phishing for
everyone who switches.

[^1]: Google announced passkeys as the default sign-in option for personal Google accounts on its Keyword blog in October 2023. Microsoft announced on its Security blog in May 2025 that new Microsoft accounts would be passwordless by default.
[^2]: W3C. *Web Authentication: An API for accessing Public Key Credentials*, Level 3. FIDO Alliance, *Passkeys* overview and Credential Exchange specifications, fidoalliance.org.
[^3]: SimpleWebAuthn documentation, simplewebauthn.dev.
