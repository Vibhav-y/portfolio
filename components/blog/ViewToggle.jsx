'use client'

import { useLayoutEffect, useSyncExternalStore } from 'react'
import { LayoutGrid, List } from 'lucide-react'
import { VIEW_ATTR, applyView, chooseView, storedView } from './view'

const OPTIONS = [
  { view: 'grid', label: 'Grid', Icon: LayoutGrid },
  { view: 'list', label: 'List', Icon: List },
]

function subscribe(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [VIEW_ATTR] })
  return () => observer.disconnect()
}

/**
 * Grid or list, for the earlier posts on the blog home (the newest post is
 * always shown large). It reads the view from <html>, and the CSS takes the
 * pressed look from the same attribute, so it's right from the first paint.
 */
export default function ViewToggle() {
  const view = useSyncExternalStore(
    subscribe,
    () => document.documentElement.getAttribute(VIEW_ATTR) || 'grid',
    () => 'grid'
  )

  // A visit that arrives by client-side navigation never runs the inline
  // script, so settle the view here too, before the first paint.
  useLayoutEffect(() => {
    applyView(storedView())
  }, [])

  return (
    <div className="v5b-viewtoggle" role="group" aria-label="Show posts as">
      {OPTIONS.map(({ view: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          data-view={option}
          aria-pressed={view === option}
          onClick={() => chooseView(option)}
        >
          <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}
