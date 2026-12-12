import { describe, it, expect } from 'vitest';
import { parseChangelogSections, changelogBodyToHtml } from '../src/lib/changelog.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SAMPLE = `# Changelog

Intro text.

---

## [Unreleased]

### Pridane
- **Prva** vec
- Druha vec

---

## [7.0.0] — 2026-06-13

### Pridane
- Android appka

### Opravene
- Bug fix

---

## [6.3.0] — 2026-06-12

### Pridane
- README

---

## [6.2.0] — 2026-06-01

- Entry A

---

## [6.1.0] — 2026-05-01

- Entry B

---

## [6.0.0] — 2026-04-01

- Entry C
`;

describe('parseChangelogSections', () => {
  it('extracts version/date/body for each ## [..] section', () => {
    const sections = parseChangelogSections(SAMPLE, 5);
    expect(sections.length).toBe(5);
    expect(sections[0].version).toBe('Unreleased');
    expect(sections[0].date).toBe('');
    expect(sections[0].body).toContain('Prva');
    expect(sections[1].version).toBe('7.0.0');
    expect(sections[1].date).toBe('2026-06-13');
  });

  it('respects the limit and keeps the newest-first order', () => {
    const sections = parseChangelogSections(SAMPLE, 2);
    expect(sections.map(s => s.version)).toEqual(['Unreleased', '7.0.0']);
  });

  it('returns an empty array for blank/missing input', () => {
    expect(parseChangelogSections('')).toEqual([]);
    expect(parseChangelogSections(null)).toEqual([]);
  });

  it('defaults to 5 sections when no limit is given', () => {
    const sections = parseChangelogSections(SAMPLE);
    expect(sections.length).toBe(5);
  });
});

describe('changelogBodyToHtml', () => {
  it('renders list items inside <ul>, bold and inline code', () => {
    const html = changelogBodyToHtml('- **Bold** item with `code`\n- Plain item', esc);
    expect(html).toBe('<ul><li><strong>Bold</strong> item with <code>code</code></li><li>Plain item</li></ul>');
  });

  it('renders subheadings and paragraphs, and escapes HTML', () => {
    const html = changelogBodyToHtml('### Pridane\nSome <script>text</script>', esc);
    expect(html).toContain('<div class="chlog-sub">Pridane</div>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>text</script>');
  });

  it('closes an open list before a heading or paragraph', () => {
    const html = changelogBodyToHtml('- item one\n### Next\nPara', esc);
    expect(html).toBe('<ul><li>item one</li></ul><div class="chlog-sub">Next</div><p>Para</p>');
  });

  it('returns empty string for empty body', () => {
    expect(changelogBodyToHtml('', esc)).toBe('');
    expect(changelogBodyToHtml(null, esc)).toBe('');
  });
});
