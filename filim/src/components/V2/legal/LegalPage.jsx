import Link from 'next/link';
import { Container, Eyebrow } from '../ui';

// A legal document (Terms of Use, Copyright Policy...) in the V2 look: a
// readable column with a contents list on wide screens. The text itself lives
// in src/content/legal/*.json, kept word for word as FILM6 provided it.

// Turns references to other FILM6 policies and the contact email into links.
const linkify = (text, selfHref = '') => {
  const parts = [];
  const re = /(contact@film6\.ai|contact page|Copyright and DMCA Policy|Copyright Policy|FILM6 Terms of Use|FILM6 Privacy Policy|Privacy Policy)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    const href = t === 'contact@film6.ai' ? 'mailto:contact@film6.ai' : t === 'contact page' ? '/contact' : /Copyright/.test(t) ? '/copyright' : /Privacy/.test(t) ? '/privacy' : '/terms';
    // A document does not link to itself.
    if (href === selfHref) parts.push(t);
    else if (href.startsWith('mailto:')) parts.push(<a key={m.index} href={href} className='text-ice hover:underline'>{t}</a>);
    else parts.push(<Link key={m.index} href={href} className='text-ice hover:underline'>{t}</Link>);
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
};

const Block = ({ b, self }) => {
  if (b.type === 'ul' || b.type === 'ol') {
    const Tag = b.type;
    return (
      <Tag className={`mt-4 space-y-2 pl-6 ${b.type === 'ol' ? 'list-decimal' : 'list-disc'} marker:text-ice/70`}>
        {b.items.map((it, i) => (
          <li key={i} className='pl-1'>{linkify(it, self)}</li>
        ))}
      </Tag>
    );
  }
  return <p className='mt-4'>{linkify(b.text, self)}</p>;
};

const anchor = (s, i) => (s.num ? `section-${s.num}` : `part-${i}`);

const LegalPage = ({ doc, eyebrow = 'Legal', self = '' }) => (
  <main className='bg-ink pb-24 pt-32 text-white lg:pt-40'>
    <Container>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className='mt-5 max-w-[20ch] font-display text-[34px] font-semibold uppercase leading-[1.05] sm:text-[48px]'>{doc.title}</h1>
      {doc.subtitle && <p className='mt-3 font-body text-[17px] text-white/70'>{doc.subtitle}</p>}
      {doc.updated && <p className='mt-2 font-body text-[13px] uppercase tracking-[0.16em] text-white/45'>Last updated: {doc.updated}</p>}

      <div className='mt-12 grid gap-12 lg:grid-cols-[260px_1fr]'>
        <nav aria-label='Contents' className='hidden lg:block'>
          <div className='sticky top-28 rounded-[18px] border border-white/10 bg-panel p-5'>
            <div className='font-body text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45'>Contents</div>
            <ol className='mt-3 space-y-2 font-body text-[13px] leading-snug'>
              {doc.sections.map((s, i) => (
                <li key={anchor(s, i)}>
                  <a href={`#${anchor(s, i)}`} className='text-white/65 hover:text-ice'>
                    {s.num ? `${s.num}. ` : ''}
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <article className='max-w-[760px] font-body text-[15px] leading-[1.75] text-white/75'>
          {doc.intro.map((b, i) => (
            <Block key={`intro-${i}`} b={b} self={self} />
          ))}
          {doc.sections.map((s, i) => (
            <section key={anchor(s, i)} id={anchor(s, i)} className='scroll-mt-28 border-t border-white/10 pt-8 mt-10 first:mt-8'>
              <h2 className='font-display text-[20px] font-semibold text-white sm:text-[22px]'>
                {s.num ? `${s.num}. ` : ''}
                {s.title}
              </h2>
              {s.blocks.map((b, j) => (
                <Block key={j} b={b} self={self} />
              ))}
            </section>
          ))}
        </article>
      </div>
    </Container>
  </main>
);

export default LegalPage;
