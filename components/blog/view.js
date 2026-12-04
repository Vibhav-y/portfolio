// ── How the blog home lists posts ───────────────────────────────────────────
// 'grid' (the newest post large, the rest as cards) or 'list' (one compact row
// per post). The reader's choice lives on <html data-blog-view>, so the CSS can
// show the right layout from the first frame, and in localStorage, so it holds
// on the next visit. Both layouts are in the page; the attribute picks one.

export const VIEW_KEY = 'blog-view'
export const VIEW_ATTR = 'data-blog-view'
export const VIEWS = ['grid', 'list']

/** Runs inline before any page paints (app/layout.jsx). */
export const VIEW_SCRIPT = `(function(){var v;try{v=localStorage.getItem('${VIEW_KEY}')}catch(e){}document.documentElement.setAttribute('${VIEW_ATTR}',v==='list'?'list':'grid')})()`

export function storedView() {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

export function applyView(view) {
  document.documentElement.setAttribute(VIEW_ATTR, view)
}

export function chooseView(view) {
  try { localStorage.setItem(VIEW_KEY, view) } catch { /* private mode: this page only */ }
  applyView(view)
}
