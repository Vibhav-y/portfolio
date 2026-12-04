// Component map for every compiled .mdx post (see mdx-components.js). Custom
// components are available by name inside a post; the tag overrides restyle
// plain markdown output.
import Figure from './Figure'
import Callout from './Callout'
import Chart from './Chart'
import Pre from './Pre'

function Anchor({ href = '', children, ...rest }) {
  const external = /^https?:\/\//.test(href)
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...rest}
    >
      {children}
    </a>
  )
}

// Markdown images (![alt](src)) render as captioned figures using alt text.
function MdImg({ src, alt }) {
  return <Figure src={src} alt={alt} caption={alt} />
}

// Tables scroll sideways inside their own frame on a narrow screen instead of
// pushing the page wider than the phone.
function Table(props) {
  return (
    <div className="v5b-table" tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  )
}

export const mdxComponents = {
  // custom components usable directly in MDX
  Figure,
  Callout,
  Chart,
  // tag overrides
  a: Anchor,
  img: MdImg,
  pre: Pre,
  table: Table,
}
