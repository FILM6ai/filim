// The legal pages (Terms, Privacy, Copyright) are edited in the admin as plain
// text and shown on film6.ai as a structured document (contents list, numbered
// sections). These two functions turn one into the other.
//
// Text format (one paragraph per line, blank lines are only spacing):
//   # TERMS OF USE                  page title
//   Subtitle: ...                   optional, right after the title
//   Updated: December 3, 2026       optional, right after the title
//   ## 1. Acceptance of the Terms   a section (the number is optional)
//   - an item                       bullet list (consecutive lines)
//   1) an item                      numbered list (consecutive lines)
//   anything else                   a paragraph

const SECTION = /^##\s+(.*)$/;
const NUMBERED_TITLE = /^(\d+(?:\.\d+)*)\.\s+(.+)$/;
const BULLET = /^[-•]\s+(.*)$/;
const NUMBERED = /^\d+\)\s+(.*)$/;

export const parseLegalText = (text = '') => {
  const doc = { title: '', subtitle: '', updated: '', intro: [], sections: [] };
  let blocks = doc.intro;
  let list = null; // the list the previous line added to
  let head = true; // still right under the title (Subtitle:/Updated: allowed)

  for (const raw of String(text).replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      list = null;
      continue;
    }
    let m;
    if (!doc.title && !doc.sections.length && !doc.intro.length && (m = line.match(/^#\s+(.*)$/))) {
      doc.title = m[1].trim();
      continue;
    }
    if (head && (m = line.match(/^subtitle:\s*(.*)$/i))) {
      doc.subtitle = m[1].trim();
      continue;
    }
    if (head && (m = line.match(/^(?:updated|last updated):\s*(.*)$/i))) {
      doc.updated = m[1].trim();
      continue;
    }
    head = false;
    if ((m = line.match(SECTION))) {
      const t = m[1].trim();
      const n = t.match(NUMBERED_TITLE);
      const section = n ? { num: n[1], title: n[2].trim(), blocks: [] } : { title: t, blocks: [] };
      doc.sections.push(section);
      blocks = section.blocks;
      list = null;
      continue;
    }
    const b = line.match(BULLET);
    const o = !b && line.match(NUMBERED);
    if (b || o) {
      const type = b ? 'ul' : 'ol';
      const item = (b || o)[1].trim();
      if (list && list.type === type) list.items.push(item);
      else blocks.push((list = { type, items: [item] }));
      continue;
    }
    list = null;
    blocks.push({ type: 'p', text: line });
  }
  return doc;
};

export const legalDocToText = (doc = {}) => {
  const out = [];
  const blocksText = (blocks = []) =>
    blocks.forEach((b) => {
      if (b.type === 'ul' || b.type === 'ol') {
        out.push(b.items.map((it, i) => (b.type === 'ul' ? `- ${it}` : `${i + 1}) ${it}`)).join('\n'));
      } else out.push(b.text);
    });
  out.push(
    [`# ${doc.title || ''}`, doc.subtitle ? `Subtitle: ${doc.subtitle}` : '', doc.updated ? `Updated: ${doc.updated}` : '']
      .filter(Boolean)
      .join('\n')
  );
  blocksText(doc.intro);
  (doc.sections || []).forEach((s) => {
    out.push(`## ${s.num ? `${s.num}. ` : ''}${s.title}`);
    blocksText(s.blocks);
  });
  return out.join('\n\n') + '\n';
};
