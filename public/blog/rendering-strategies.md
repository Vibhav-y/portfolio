# Where Should You Render? A Field Guide to Web Rendering Strategies

> What CSR, SSR, SSG, ISR and edge rendering each optimize for, the numbers that separate them, and how I pick one for each route.

- Author: Vibhav Yadav
- Published: 2026-06-22
- Reading time: 4 min
- Tags: Performance, Next.js, Rendering, SEO
- Web page: https://vibhavy.dev/blog/rendering-strategies

"Should this page be server-rendered?" assumes one answer for the whole app,
but in practice I make the decision per route. Routes differ in how fresh their
data has to be, how much search ranking matters, and how long someone will look
at a blank screen before giving up. Next.js lets you choose a rendering strategy
for each route, so a single app can mix several. This post covers the options
and when I use each one.

## The five strategies

- CSR (client-side rendering) ships an empty shell, then fetches data and renders in the browser.
- SSR (server-side rendering) renders HTML on the server for every request.
- SSG (static site generation) renders HTML once, at build time.
- ISR (incremental static regeneration) is SSG where pages regenerate in the background after a set time.
- Edge rendering runs SSR or ISR on a CDN node close to the user.

## The metric that decides it

Most of the choice comes down to how soon the first meaningful paint arrives,
and how much data freshness you give up to get it there sooner. Roughly, the
latency a user perceives is

$$
T_{\text{paint}} = T_{\text{network}} + T_{\text{server}} + T_{\text{hydrate}}
$$

CSR pushes $T_{\text{server}} \to 0$ but pays a large $T_{\text{hydrate}}$ and
shows a blank screen while data loads. SSG pushes both $T_{\text{server}}$ and
$T_{\text{network}}$ toward their floor because the HTML is already on a CDN,
but a page is only as fresh as the last build. Each strategy makes one of these
terms larger in exchange for making another smaller.

*Chart: Illustrative trade-off: SSG wins on time-to-first-byte but risks serving stale content; SSR is always fresh but pays a server cost per request.*

| strategy | TTFB (ms) | Staleness risk (0-100) |
| --- | --- | --- |
| CSR | 40 | 5 |
| SSR | 180 | 0 |
| SSG | 30 | 70 |
| ISR | 35 | 25 |
| Edge | 60 | 5 |

> **Aside: Fast bytes can still feel slow**
>
> A fast TTFB followed by a heavy hydration step can still feel slow, so measure
> Interaction to Next Paint (INP) as well as when the bytes arrive. A static page
> that ships 300 KB of JS can lose to an SSR page that ships 30.

## Picking per route

In a Next.js app, I set the strategy in each route's page file:

`app/blog/[slug]/page.jsx`

```jsx
// Static by default: the content changes only when I redeploy.
export const dynamic = 'force-static'

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }))
}

// A dashboard route, by contrast, opts into per-request rendering:
//   export const dynamic = 'force-dynamic'
```

For the kinds of routes I usually build, it works out like this:

| Route type            | Freshness need | Best fit     |
| --------------------- | -------------- | ------------ |
| Marketing / docs      | Low            | SSG          |
| Blog / articles       | Low to medium  | SSG or ISR   |
| Product listings      | Medium         | ISR          |
| Personalized dashboard| Per-request    | SSR / Edge   |
| Highly interactive app| Client state   | CSR shell    |

## A concrete example

This blog uses SSG. Every post is an MDX file compiled at build time into static
HTML and served from a CDN, so $T_{\text{server}} = 0$ at request time. Content
only updates when I redeploy, which suits writing: a post doesn't change between
deploys, and I'd rather pay the rendering cost once at build time than on every
read.[^1]

If these were product pages with hourly price changes, I'd switch the same route
to ISR with a short revalidation window and get 90% of the speed with a fraction
of the staleness.[^2]

## Choosing for your own app

Go through the routes one at a time. For each, decide how stale its data is
allowed to be and how much a blank first paint costs the person waiting on it,
then pick from the table above. A marketing page, a blog post and a dashboard
in the same app can each end up with a different answer.

[^1]: Osmani, A. (2019). *Rendering on the Web*. web.dev. Still the clearest breakdown of these trade-offs that I know of.
[^2]: Next.js documentation, *Incremental Static Regeneration*, nextjs.org/docs.
