'use client'

import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import './home.css'
import SmoothScroll from './SmoothScroll'
import MoodShift from './MoodShift'
import Intro from './Intro'
import { INTRO_ATTR, registerIntroWorker } from './introGate'
import Nav from './Nav'
import Hero from './Hero'
import About from './About'
import Projects from './Projects'
import Process from './Process'
import Stack from './Stack'
import Proof from './Proof'
import Contact from './Contact'
import Footer from './Footer'

export default function Home() {
  // 'play' in the server HTML; 'skip' when the opening is taken away, which
  // zeroes the hero's entrance delay in CSS
  const [intro, setIntro] = useState('play')

  // Paint the page ground on <html> and <body> so the light theme in
  // globals.css never shows through — not on overscroll, not under the
  // scrollbar, not past the footer. Scoped by attribute so the blog is
  // untouched.
  useEffect(() => {
    const html = document.documentElement
    html.dataset.v5 = '1'
    document.body.dataset.v5 = '1'
    return () => {
      delete html.dataset.v5
      delete document.body.dataset.v5
    }
  }, [])

  // Always open at the top. Browsers restore the old scroll position on a
  // reload, which left the page part-way down with the hero under the nav and
  // the opening measuring a portrait that was off screen. A link to a section
  // (a #hash) still lands on that section.
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    if (!window.location.hash) window.scrollTo(0, 0)
  }, [])

  // Install the worker the opening's hard-refresh check relies on, once the
  // page is up; and on the way out, mark the opening spent, so a return to
  // this page from inside the site renders without it from the first frame.
  useEffect(() => {
    registerIntroWorker()
    return () => document.documentElement.setAttribute(INTRO_ATTR, 'skip')
  }, [])

  const handleIntroSkip = useCallback(() => setIntro('skip'), [])

  return (
    <div className="v5" data-intro={intro}>
      <a className="v5-skip" href="#main">Skip to content</a>
      <Intro onSkip={handleIntroSkip} />
      <SmoothScroll />
      <MoodShift />
      <Nav />
      <main id="main">
        <Hero />
        <About />
        <Projects />
        <Process />
        <Stack />
        <Proof />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
