// ── When the home page plays its opening ────────────────────────────────────
// Only on a hard refresh, and on a visitor's very first load. Not on a normal
// refresh, a later visit, back/forward, or a move between pages inside the
// site, and never for crawlers, bots or reduced motion.
//
// A page can't ask the browser whether a reload was hard, but a hard refresh
// skips service workers. public/intro-sw.js is a worker that does nothing
// else; with it installed, every ordinary load is controlled by it and a hard
// refresh is not. The first visit has no worker yet, so it plays too.
//
// It runs from the root layout's <head> on every full page load, and can only
// answer "play" when that load is the home page itself; a load that starts on
// the blog says "skip", so moving to the home page from there never plays it.
//
// The answer goes on <html data-intro="play|skip"> before the page paints, so
// the opening (pure CSS in home.css) never flashes on a load that skips it.
// With no script at all the attribute is never set and the CSS leaves the
// opening out, so a crawler that doesn't run JavaScript gets the page as is.

export const INTRO_ATTR = 'data-intro'
export const INTRO_WORKER = '/intro-sw.js'

const BOTS =
  'bot|crawl|spider|slurp|bingpreview|facebookexternalhit|facebot|twitterbot|linkedinbot|embedly|pinterest|whatsapp|telegrambot|discordbot|applebot|lighthouse|headless|preview|scraper|fetch'

export const INTRO_SCRIPT = `(function(){var d=document.documentElement,p=false;try{var n=navigator,b=new RegExp('${BOTS}','i').test(n.userAgent)||n.webdriver;var w='serviceWorker' in n;var r=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;p=location.pathname==='/'&&!b&&w&&!n.serviceWorker.controller&&!document.hidden&&!r}catch(e){}d.setAttribute('${INTRO_ATTR}',p?'play':'skip')})()`

/** Installs the worker the check above relies on; harmless to call often. */
export function registerIntroWorker() {
  if (!('serviceWorker' in navigator)) return
  navigator.serviceWorker.register(INTRO_WORKER).catch(() => {
    // no worker (private browsing, blocked): every load then looks fresh to
    // the check, which plays the opening; nothing else depends on it
  })
}
