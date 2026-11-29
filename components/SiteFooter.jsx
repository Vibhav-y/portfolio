import Link from 'next/link'
import { ArrowUp } from 'lucide-react'
import { playground as s } from '../app/styleNames'
import DotMatrixSignature from './DotMatrixSignature'

export default function SiteFooter() {
  return (
    <section className={`${s.contact} ${s.footerCard}`} aria-label="Site footer">
      <div className={s.dotMatrixWrap}><DotMatrixSignature /></div>
      <footer className={s.footer}>
        <span>© {new Date().getFullYear()} Vibhav Yadav<br/><small>A little logic. A lot of heart.</small></span>
        <div>
          <a href="https://github.com/Vibhav-y" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/vibhav-yadav/" target="_blank" rel="noreferrer">LinkedIn</a>
          <Link href="/blog">Notes</Link>
        </div>
        <a href="#" className={s.backTop} aria-label="Back to top"><ArrowUp size={20}/></a>
      </footer>
    </section>
  )
}
