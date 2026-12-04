// Image + caption, numbered in the order it appears in the note (blog.css
// counts figures and charts together). Static-export safe: a plain <img>.
// A drawing can come in two versions, one for each reading theme: pass the
// dark-page one as srcDark and the page shows whichever matches.
// Usage in MDX:  <Figure src="/blog/foo.svg" srcDark="/blog/foo-dark.svg" alt="…" caption="…" wide />
export default function Figure({ src, srcDark, alt = '', caption, wide = false, credit }) {
  const label = alt || caption || ''
  return (
    <figure className={`v5b-fig${wide ? ' v5b-fig--wide' : ''}`}>
      <div className="v5b-fig__frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={label} loading="lazy" decoding="async" data-theme={srcDark ? 'light' : undefined} />
        {srcDark ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={srcDark} alt={label} loading="lazy" decoding="async" data-theme="dark" />
        ) : null}
      </div>
      {caption || credit ? (
        <figcaption>
          <span>
            {caption}
            {credit ? <span className="v5b-fig__credit">{credit}</span> : null}
          </span>
        </figcaption>
      ) : null}
    </figure>
  )
}
