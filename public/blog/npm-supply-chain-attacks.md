# 646 Packages I Didn't Write: What the npm Attacks of 2025 Mean for Your Project

> In 2025, attackers phished npm maintainers and released a worm that spread through package install scripts. What actually happened, how it got onto developers' machines, and the specific settings that would have kept a typical Next.js project out of it, using this site's own dependencies as the example.

- Author: Vibhav Yadav
- Published: 2026-12-03
- Reading time: 9 min
- Tags: Security, npm, JavaScript, Supply Chain
- Web page: https://vibhavy.dev/blog/npm-supply-chain-attacks

This website has 30 dependencies in its `package.json`. When I run
`npm install`, the lockfile resolves those 30 into 646 packages. I chose the
30. I have never read the code of most of the other 616, and every one of them
runs with my user's permissions the moment it's installed or imported.

That has always been true of JavaScript projects, and for a long time it
mostly didn't matter. Then 2025 showed how much damage it can do when
attackers take over the accounts of the people who publish those packages.
This post goes through what happened, how the attacks reached developers, and
what I'd change in a project like this one so the next one is less likely to
land.

## What happened

In early September 2025, maintainers of popular npm packages received emails
that looked like they came from npm, asking them to update their two-factor
authentication. The link led to a look-alike domain. At least one maintainer
of very widely used packages, including `chalk` and `debug`, entered their
credentials and a one-time code there, and the attackers used the account to
publish new versions with malicious code added. The code targeted
cryptocurrency transactions in the browser, rewriting wallet addresses so
payments went to the attacker. The bad versions were found and removed within
hours, but together these packages are downloaded billions of times a week, and any
project that installed fresh versions during that window pulled them in.[^1]

About a week later came a different kind of attack, which researchers named
Shai-Hulud. It was a worm. Infected package versions included an install
script that ran on the developer's or CI machine, searched it for secrets such
as npm tokens and cloud credentials, and published what it found to public
GitHub repositories. If it found an npm token, it used it to publish infected
versions of the other packages that token could publish, which is how it
spread from one maintainer to the next without anyone clicking anything.
Hundreds of packages were affected. A second, larger wave followed in late
November 2025 and ran its payload even earlier in the install process.[^2]

GitHub, which runs npm, responded with changes to publishing: stronger
two-factor requirements, shorter-lived tokens, retiring the older long-lived
"classic" tokens, and pushing package authors toward publishing from CI with
short-lived credentials instead of tokens stored on laptops.[^3]

## How the attacks got in

The details differed, but both attacks went through the same few gaps.

The first was the publisher's account. A password plus a one-time code can be
phished, because a fake site can ask for both and pass them on in real time.
That's the exact weakness I wrote about in the
[passkeys post](https://vibhavy.dev/blog/passkeys-for-web-developers): a passkey or hardware key
only works on the real domain, so the look-alike site would have had nothing
to collect.

The second was install scripts. npm runs a package's `preinstall`,
`install` and `postinstall` scripts automatically, for every package in the
tree, as the user running the install. The worm needed nothing else: install
the package and its code runs, with access to the files, environment variables
and tokens on that machine.

The third was how quickly new versions spread. A dependency written as
`"debug": "^4.3.4"` accepts any later 4.x release. A fresh `npm install`
without a lockfile, a Renovate or Dependabot update merged quickly, or a CI job
that regenerates the lockfile will pick up a version published an hour ago.
Both attacks were caught within hours to days, so anything that waited a few
days before taking new versions would have missed most of them.

## Looking at this site's dependencies

Before changing anything, I wanted to know what this project actually
installs. The lockfile already records most of it. npm marks every package
that has an install script with `hasInstallScript`, so a short script can list
them:

`audit-deps.js`

```js
const lock = require('./package-lock.json')
const pkg = require('./package.json')

const packages = Object.entries(lock.packages).filter(([path]) => path)
const withScripts = packages
  .filter(([, info]) => info.hasInstallScript)
  .map(([path]) => path.replace(/.*node_modules\//, ''))

const ranges = Object.values({ ...pkg.dependencies, ...pkg.devDependencies })
  .filter((version) => /^[\^~]/.test(version))

console.log('total packages:', packages.length)
console.log('with install scripts:', withScripts)
console.log('direct deps on ^ or ~ ranges:', ranges.length)
```

For this site the output is:

| What                                | Count | Details                                |
| ----------------------------------- | ----- | -------------------------------------- |
| Direct dependencies                 | 30    | 23 runtime, 7 dev                      |
| Packages in the lockfile            | 646   |                                        |
| Packages with install scripts       | 3     | `fsevents`, `sharp`, `unrs-resolver`   |
| Direct dependencies on `^` or `~`   | 30    | All of them                            |

Three install scripts out of 646 packages is a short list I can reason about,
and none of them is something I installed directly. `sharp` comes in through
Next.js for image processing, `fsevents` comes through Tailwind's file watcher
and only installs on macOS, and `unrs-resolver` comes through Next's ESLint
config. All three use their scripts to set up native binaries. Any other package that starts running
code at install time after an update should be treated as a red flag, and
right now nothing would warn me if that happened. Every direct dependency also
floats on a `^` range, so the lockfile is the only thing pinning versions.

## Install exactly what the lockfile says

`npm install` can change `package-lock.json` when it resolves newer versions
that still fit the ranges. `npm ci` can't. It installs exactly what the
lockfile lists, fails if the lockfile and `package.json` disagree, and starts
from an empty `node_modules`.

```bash
# local work: allowed to update the lockfile
npm install

# CI and deploys: exactly what was committed, or fail
npm ci
```

With CI and deploys on `npm ci`, a new version only reaches the build when a
commit changes the lockfile. That puts every dependency update in a diff
someone can look at, and a lockfile diff that adds a package nobody asked for,
or a new `hasInstallScript: true`, is worth stopping on.

## Don't run install scripts you haven't approved

npm can skip install scripts entirely:

`.npmrc`

```ini
ignore-scripts=true
```

That setting applies to the project's own scripts as well, and it breaks any
dependency that really needs its script, so on its own it's blunt. pnpm has a
better model. Since version 10, pnpm doesn't run dependencies' install scripts
by default, and you list the ones you trust:

`pnpm-workspace.yaml`

```yaml
onlyBuiltDependencies:
  - sharp
  - fsevents
  - unrs-resolver
```

If a new package in the tree wants to run a script, pnpm skips it and tells
you, and nothing runs until someone adds it to the list. With this site's
three packages, the list above is the whole configuration. pnpm has been
adjusting these settings between releases, so check its docs for the exact
names in the version you use.

## Wait before taking new versions

Both 2025 attacks were cleaned up within hours to days. A rule that new
versions have to be a few days old before they're installed would have kept a
project clear of nearly all of the bad releases, at the cost of getting
legitimate updates a few days later.

Several tools support this now. pnpm has a `minimumReleaseAge` setting, in
minutes. Renovate has a `minimumReleaseAge` option for the pull requests it
opens. Dependabot has a `cooldown` setting:

`.github/dependabot.yml`

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    cooldown:
      default-days: 7
```

Security fixes are the obvious exception. When a dependency has a published
vulnerability, waiting a week means a week of running the vulnerable version,
so those updates should skip the delay and get a closer read instead.

## Keep secrets away from installs

The worm was only dangerous because install scripts ran on machines that had
tokens lying around. In CI, the install step rarely needs any secrets. If the
job that runs `npm ci` has no deploy keys, cloud credentials or npm tokens in
its environment, a malicious install script finds nothing worth stealing.

On a laptop it's harder, because the developer's machine has everything. The
practical steps are small: don't keep a long-lived npm token in `~/.npmrc` if
you don't publish packages, use short-lived credentials for cloud CLIs where
the provider supports them, and keep `.env` files out of directories you
install untrusted code into.

## If you publish packages

Most of the 2025 damage came through publishers' accounts, so the biggest
improvements are on that side.

Use a passkey or hardware key for your npm account's two-factor
authentication, instead of an authenticator app code that a phishing page can
relay. Then stop publishing from your laptop. npm's trusted publishing lets a
GitHub Actions workflow publish using a short-lived identity token from
GitHub, so there's no long-lived npm token to steal in the first place:

`.github/workflows/publish.yml`

```yaml
permissions:
  id-token: write    # lets the job request a short-lived OIDC token
  contents: read

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          registry-url: https://registry.npmjs.org
      - run: npm install -g npm@latest   # trusted publishing needs npm 11.5.1 or later
      - run: npm ci
      - run: npm publish
```

The package also has to be linked to that repository and workflow in its
settings on npmjs.com. Packages published this way get a provenance
attestation, which lets anyone check which repository and workflow built a
given version. `npm audit signatures` verifies those attestations for the
packages in your tree.

## The list for this site

For this repository, the changes come out short:

1. Make sure deploys install with `npm ci`.
2. Treat any lockfile change that adds an install script as something to stop
   and read.
3. Add a seven-day cooldown to dependency update pull requests, with
   exceptions for security fixes.
4. Either move to pnpm and allow only `sharp`, `fsevents` and `unrs-resolver`
   to run install scripts, or keep npm and check the `hasInstallScript` list in
   CI so it fails when the list grows.
5. Keep build secrets out of the install step.

None of this protects against a maintainer who is malicious from the start,
or a bad version that stays quiet for weeks before anyone notices. It does
close the specific doors that the 2025 attacks walked through, and most of it
is a few lines of configuration.

[^1]: The September 2025 compromise of `chalk`, `debug` and related packages was reported by several security firms, including Aikido Security and Socket, on September 8, 2025.
[^2]: The Shai-Hulud worm was reported in mid-September 2025 by researchers at Socket, StepSecurity and others, and the US Cybersecurity and Infrastructure Security Agency (CISA) issued an alert about it. The second wave was reported in late November 2025.
[^3]: GitHub blog, September 2025, describing its plan for a more secure npm supply chain.
