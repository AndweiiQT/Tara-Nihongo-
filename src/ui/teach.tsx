import { parseRuby } from '../lib/ruby'
import { Ja } from './parts'
const PARTICLES = new Set(['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の', 'か', 'や', 'から', 'まで', 'より', 'こと', 'ことが', 'などが'])
const Ruby = ({ t }: { t: string }) => <>{parseRuby(t).map((p, i) => p.ruby ? <ruby key={i}>{p.base}<rt>{p.ruby}</rt></ruby> : p.base)}</>
/** Japanese with the taught part between stars in color: わたし*は*… */
export const Marked = ({ children }: { children: string }) => <span lang="ja" className="ja">{children.split('*').map((t, i) => i % 2 ? <b key={i}><Ruby t={t} /></b> : <Ruby key={i} t={t} />)}</span>
/** One sentence in pieces, each with its job below. */
export function Builder({ parts, english }: { parts: { text: string; role: string }[]; english: string }) {
  return <figure className="builder"><div>{parts.map((p, i) => <span key={i} className={PARTICLES.has(p.text) ? 'joint' : ''}><Ja>{p.text}</Ja><small>{p.role}</small></span>)}</div><figcaption>{english}</figcaption></figure>
}
