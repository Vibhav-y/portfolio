# One Person, Many Channels: The Audience Data Layer in AudienceOS

> Every channel a business uses knows a slice of each customer. This is how AudienceOS stitches those slices into one person, keeps an event log instead of overwriting rows, compiles segments to SQL, and credits revenue to the campaign that earned it.

- Author: Vibhav Yadav
- Published: 2026-10-21
- Reading time: 14 min
- Tags: Data Modeling, PostgreSQL, AudienceOS, Attribution
- Web page: https://vibhavy.dev/blog/one-audience-data-layer

A small online store already talks to its customers in four or five places. The
email tool has addresses and open history. The store has orders. WhatsApp has
phone numbers and replies. The website has anonymous visits with a cookie. Each
system is right about its own slice, and none of them can answer a plain
question like "who used to buy from us every month and stopped three months
ago?"

Answering that needs one row per person with all of their history behind it.
In AudienceOS that row is also what the agent from the [last
post](https://vibhavy.dev/blog/agents-with-approval-gates) queries when it builds a campaign, and
what a person checks when they review one. If the data layer is wrong, every
proposal built on it is wrong in the same way.

This post goes through how that layer is put together in PostgreSQL: matching
identities to people, storing events, deriving profiles, compiling segments,
and tracing revenue back. The SQL and TypeScript here are simplified from the
real code, but the tables and the rules are the same.

## The questions it has to answer

I designed the schema backwards from the questions people ask most. Three of
them cover most of the product:

| Question                                              | Needs                                  |
| ----------------------------------------------------- | -------------------------------------- |
| Who hasn't ordered in 90 days but used to order often? | Orders from the store, per person      |
| Who opened our emails last month but didn't buy?      | Email opens and orders, joined         |
| Which campaign brought in this week's revenue?        | Deliveries and orders, joined by time  |

Every row in that table joins data from two systems that have never heard of
each other. The store knows `customer 4471`. The email tool knows
`priya.s@example.com`. Nothing in either system says they are the same person,
so the first job is to work that out.

## Identities and people

The model has two tables. A `person` is AudienceOS's own idea of a human being.
An `identity` is anything a channel uses to recognise someone: an email
address, a phone number, a store customer ID, a website cookie. A person has
many identities, and each identity belongs to exactly one person.

`schema.sql`

```sql
create table people (
  id          uuid primary key default gen_random_uuid(),
  merged_into uuid references people (id),
  created_at  timestamptz not null default now()
);

create table identities (
  kind      text not null,        -- 'email', 'phone', 'store_customer', 'web_cookie'
  value     text not null,        -- normalized, see below
  person_id uuid not null references people (id),
  verified  boolean not null default false,
  source    text not null,        -- which integration told us
  primary key (kind, value)
);
```

The primary key on `(kind, value)` does a lot of work. It means an email
address can only ever point at one person, so two integrations that both report
`priya.s@example.com` land on the same row without any extra logic.

That only works if both integrations write the address the same way, which
they don't. One sends `Priya.S@Example.com `, with a trailing space. Phone
numbers are worse: `098765 43210`, `+91 98765 43210` and `9876543210` are the
same number. So every identity is normalized before it touches the table.

`normalize.ts`

```ts
import { parsePhoneNumberFromString } from 'libphonenumber-js'

export function normalize(kind: IdentityKind, raw: string): string | null {
  switch (kind) {
    case 'email':
      return raw.trim().toLowerCase()
    case 'phone': {
      // most of our users are in India, so a number with no country code
      // is read as Indian; anything that doesn't parse is dropped
      const phone = parsePhoneNumberFromString(raw.trim(), 'IN')
      return phone?.isValid() ? phone.number : null // E.164: +919876543210
    }
    default:
      return raw.trim()
  }
}
```

I left some normalizations out on purpose. Gmail ignores dots in the local
part, so `priya.s@gmail.com` and `priyas@gmail.com` reach the same inbox, and
it's tempting to strip them. Other providers don't work that way, and a rule
that is right for one domain and wrong for the rest will eventually merge two
strangers. A phone number that `libphonenumber` can't validate is dropped
rather than stored half-cleaned for the same reason.

## Deciding that two records are one person

When an event arrives, its identity is looked up. If the identity exists, the
event belongs to that person. If it doesn't, a new person is created for it.
The interesting case is an event that carries two identities. A store order
usually has both a customer ID and an email address, and those can point at
two different people that AudienceOS created earlier from different sources.

Then the two people have to be merged. The rule I settled on is strict:
AudienceOS merges automatically only on an exact match of a verified email
address or phone number. A store order with a confirmed email counts. A web
form where someone typed an address nobody has checked does not, and neither
does a similar name or the same city.

> **Careful: A wrong merge is worse than a missed one**
>
> If two records for the same customer stay separate, the cost is a slightly
> smaller segment and a report that undercounts. If two different customers are
> merged, one of them can get a message written from the other's order history,
> which can include what they bought and where it was delivered. I'll take the
> undercount.

A merge moves every identity from the losing person to the surviving one and
marks the loser as merged. Events stay where they are, because they are keyed
by identity and not by person, so they follow their identities to the new
owner automatically.

`merge.ts`

```ts
export async function merge(survivor: string, loser: string, reason: string) {
  await db.transaction(async (tx) => {
    const moved = await tx.query(
      `update identities set person_id = $1
        where person_id = $2
        returning kind, value`,
      [survivor, loser],
    )
    await tx.query(`update people set merged_into = $1 where id = $2`, [survivor, loser])
    await tx.query(
      `insert into merge_log (survivor_id, loser_id, identities, reason)
       values ($1, $2, $3, $4)`,
      [survivor, loser, JSON.stringify(moved.rows), reason],
    )
  })
}
```

The `merge_log` row is there so a merge can be undone. Even with strict rules,
bad merges happen: a family sharing one email address, or a shop assistant who
typed their own phone number into a customer's order. Undoing a merge reads
the log, moves the listed identities back to the old person, and clears
`merged_into`. Without the log, nobody could tell which identities belonged to
whom before the merge, and splitting the person back apart would be guesswork.

## Events in, profiles out

Everything a channel reports becomes a row in one `events` table: an order, an
email open, a click, a page view, a WhatsApp reply. The table is append only.
Nothing in it is ever updated in place.

`schema.sql`

```sql
create table events (
  id              bigint generated always as identity primary key,
  source          text not null,
  source_event_id text not null,
  identity_kind   text not null,
  identity_value  text not null,
  type            text not null,       -- 'order', 'email_open', 'page_view', ...
  occurred_at     timestamptz not null,
  received_at     timestamptz not null default now(),
  payload         jsonb not null,
  unique (source, source_event_id)
);
```

The `unique (source, source_event_id)` constraint handles duplicates. Webhooks
get retried, and nightly imports overlap with the day before. A repeated event
hits the constraint and is ignored with `on conflict do nothing`, so an
integration can resend everything without inflating anyone's order count.

Keeping both `occurred_at` and `received_at` matters for the same messy
reasons. An order placed on Tuesday can arrive on Friday when an import
catches up. Profiles use `occurred_at`, so a late event lands in the right
place in someone's history instead of looking like a fresh purchase.

I chose an event log over a `customers` table that each integration updates
because the way profiles are computed keeps changing. Say a store decides that
refunded orders shouldn't count toward a customer's order total. With events,
that's a new query over the same rows, and every profile can be recomputed.
With a table that integrations overwrite, the old numbers are already gone and
there's nothing to recompute from.[^1]

Profiles are derived from those events. For now that is a materialized view:

`profiles.sql`

```sql
create materialized view profiles as
select
  p.id as person_id,
  max(e.occurred_at) filter (where e.type = 'order')       as last_order_at,
  count(*)           filter (where e.type = 'order')       as order_count,
  coalesce(sum((e.payload ->> 'amount')::numeric)
           filter (where e.type = 'order'), 0)             as total_spent,
  max(e.occurred_at) filter (where e.type = 'email_open')  as last_email_open_at,
  array(
    select distinct c.channel
    from identities i2
    join consents c
      on c.identity_kind = i2.kind and c.identity_value = i2.value
    where i2.person_id = p.id and c.granted
  ) as reachable_channels
from people p
join identities i on i.person_id = p.id
join events e on e.identity_kind = i.kind and e.identity_value = i.value
where p.merged_into is null
group by p.id;

create unique index on profiles (person_id);
```

The unique index is required for `refresh materialized view concurrently`,
which rebuilds the view without locking out the reads that the segment builder
is making at the same moment.

## Consent belongs to the identity

`reachable_channels` comes from a `consents` table keyed by identity rather
than by person. If Priya unsubscribes from email, that tells us nothing about whether she wants WhatsApp
messages, and merging her email identity with her phone identity must not
carry an email opt-in over to her phone number without anyone noticing.

So a person can be reachable on email and not on SMS, or the other way round,
and every segment query filters on the channel the campaign will actually use.
A person with no reachable channel still appears in reports and attribution.
They just can't be put in a campaign.

## Segments are filters, compiled to SQL

In the segment builder, a person picks conditions: days since last order,
number of orders, which channels the person can be reached on. The agent builds
the same kind of filter when it proposes an audience. Either way the filter is
stored as JSON, and it's compiled to SQL only when it runs.

`segment.ts`

```ts
type Condition =
  | { field: 'days_since_last_order'; op: 'gt' | 'lt'; value: number }
  | { field: 'order_count'; op: 'gt' | 'lt' | 'eq'; value: number }
  | { field: 'reachable_on'; value: 'email' | 'sms' | 'whatsapp' }

type Filter = { all: Condition[] }

const OPS = { gt: '>', lt: '<', eq: '=' } as const

export function compile(filter: Filter) {
  const where: string[] = []
  const params: unknown[] = []

  for (const c of filter.all) {
    params.push(c.value)
    const p = `$${params.length}`

    switch (c.field) {
      case 'days_since_last_order':
        // "more than 90 days since" means the last order is older than 90 days ago
        where.push(`last_order_at ${c.op === 'gt' ? '<' : '>'} now() - make_interval(days => ${p})`)
        break
      case 'order_count':
        where.push(`order_count ${OPS[c.op]} ${p}`)
        break
      case 'reachable_on':
        where.push(`${p} = any(reachable_channels)`)
        break
    }
  }

  return {
    sql: `select person_id from profiles where ${where.join(' and ') || 'true'}`,
    params,
  }
}
```

Storing the filter instead of a list of people means a segment is always
current. "Lapsed for 90 days" on Monday and on Friday are different groups,
and the segment returns whichever is true when it's run. The approval gate in
the previous post depends on exactly this: it fingerprints the resolved list at
approval time, so it can tell when the group has changed since.

Every value goes in as a query parameter, and the fields come from a fixed set
in the `switch`. The agent writes filters, and the agent reads customer data
that anyone could have typed into a form. Neither the agent nor a customer's
text ever gets to write SQL.

This code has one trap that's easy to miss. Someone who has never ordered has a
`null` `last_order_at`, and `null < anything` is not true in SQL, so they drop
out of "more than 90 days since last order". For a win-back campaign that's
usually right, since they never bought in the first place, but it's surprising
when you expect them in the count. The builder should say so under the live
count, which is on my list.

The live count itself is the same query wrapped in `select count(*)`, run a
few hundred milliseconds after the person stops changing conditions. It reads
only from `profiles`, which is small and indexed, so it stays quick even when
the events table is large.

## Tracing revenue back

Attribution answers the last question in the table at the top: which campaign
earned this order? AudienceOS records every message it sends in a `deliveries`
table, one row per person per campaign. Orders are events. Joining the two by
person and time gives a candidate answer.

The default rule is last touch within a window: an order is credited to the
most recent delivery that reached the same person in the seven days before the
order was placed.

`attribute.sql`

```sql
insert into attributions (order_id, delivery_id, campaign_id, rule, amount)
select distinct on (o.id)
  o.id, d.id, d.campaign_id, 'last_touch_7d', o.amount
from orders o                      -- a view over events where type = 'order'
join deliveries d
  on d.person_id = o.person_id
 and d.delivered_at <= o.placed_at
 and d.delivered_at >  o.placed_at - interval '7 days'
where o.placed_at >= $1
order by o.id, d.delivered_at desc
on conflict (order_id, rule) do nothing;
```

`distinct on (o.id)` with `order by o.id, d.delivered_at desc` keeps one row
per order, the latest delivery before it. The `rule` column is stored with
every credit, and `(order_id, rule)` is unique, so the job can rerun safely and
a second rule can be computed alongside the first without overwriting it.

Last touch is only one way to split the credit, and each way gives a different
answer to the same question:

| Rule          | Credits                                   | Good for                       | Misleads when                         |
| ------------- | ----------------------------------------- | ------------------------------ | ------------------------------------- |
| Last touch    | The latest message before the order       | Short campaigns, quick buys    | Earlier messages did the convincing   |
| First touch   | The first message in the window           | Finding what starts interest   | The final reminder closed the sale    |
| Linear        | Every message in the window, split evenly | Long journeys over many sends  | One message clearly mattered most     |

> **Note: Show the rule next to the number**
>
> An attribution number is the output of a rule someone chose, and a different
> rule gives a different number. AudienceOS prints the rule and the window beside
> every revenue figure, so "₹42,000 from the Diwali win-back" always reads as
> "under last touch, 7 days".

None of these rules can tell whether the customer would have bought anyway.
Someone who orders every month will keep getting credited to whatever message
they received last. The honest way to measure that is a holdout: leave a random
slice of the segment out of the campaign and compare how much the two groups
spend. That is the next thing I want to build, because without it the
attribution numbers will always flatter the campaigns.

## What it costs

The event table only grows. Every page view and email open is a row, and most
queries only care about the last year. The plan is to partition `events` by
month on `occurred_at`. PostgreSQL requires a unique constraint on a
partitioned table to include the partition key,[^2] so
`unique (source, source_event_id)` will become
`unique (source, source_event_id, occurred_at)`. That still catches every
duplicate, since a retried event carries the same timestamp.

Profiles lag behind events. A full refresh of the materialized view gets
slower as the table grows, and an order placed a minute ago doesn't show up in
a segment until the next refresh. That's fine for campaigns, which are planned
over days, but it will need to become an incrementally updated table before the
data gets much bigger.

Merges need the most care. Every merge changes who somebody is, so merges are
logged, reversible, and run only on strict rules. Normalization needs its own
tests, one for each phone and email format that turns up in real exports,
because a normalizer bug creates duplicate people without raising a single
error.

## What I'd change next

- Suggested merges. The strict rule misses real matches, such as the same
  phone number written in two formats that both fail validation. I'd like
  AudienceOS to propose those merges with its reasons and let a person approve
  them, the same way campaigns work.
- Holdout groups on every campaign, so attribution sits next to a measured
  difference instead of standing alone.
- Incremental profiles, updated as events arrive, so a segment can be trusted
  to within a minute rather than within a refresh cycle.

[^1]: Kleppmann, M. (2017). *Designing Data-Intensive Applications*, chapter 11, "Stream Processing". O'Reilly Media.
[^2]: PostgreSQL Global Development Group. *PostgreSQL Documentation*, section 5.12, "Table Partitioning": limitations of declarative partitioning.
