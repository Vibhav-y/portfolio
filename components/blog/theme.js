'use client'

// ── The blog's reading theme ────────────────────────────────────────────────
// A reader picks dark or light; until they do, the blog follows their
// system's setting. The choice lives on <html data-blog-theme>, so the CSS
// can paint from the first frame, and in localStorage, so it carries from one
// note to the next. Everything that has to know the theme in script (the
// charts, the toggle) reads it from that attribute through useBlogTheme().

import { useSyncExternalStore } from 'react'

export const THEME_KEY = 'blog-theme'
const ATTR = 'data-blog-theme'

/** Runs inline before any page paints (app/layout.jsx), so a reader who
 *  chose light never sees a dark frame first. Kept tiny and dependency-free. */
export const THEME_SCRIPT = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}if(t!=='light'&&t!=='dark'){t=window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}d.setAttribute('${ATTR}',t)})()`

function stored() {
  try {
    const t = localStorage.getItem(THEME_KEY)
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null
  }
}

export function systemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

/** The theme to start on: the reader's own choice, else the system's. */
export function initialTheme() {
  return stored() ?? systemTheme()
}

export function hasChoice() {
  return stored() !== null
}

export function applyTheme(theme) {
  document.documentElement.setAttribute(ATTR, theme)
}

export function chooseTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme) } catch { /* private mode: this page only */ }
  applyTheme(theme)
}

function subscribe(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [ATTR] })
  return () => observer.disconnect()
}

/** 'dark' | 'light', kept in step with the attribute. The server renders dark,
 *  the site's own ground; nothing that reads this renders on the server. */
export function useBlogTheme() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.getAttribute(ATTR) || 'dark',
    () => 'dark'
  )
}
