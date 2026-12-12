/* Pure parsing/rendering helpers for the About tab's "last N changelog entries" view. */

export function parseChangelogSections(markdown, limit) {
  if (!markdown) return [];
  const lines = String(markdown).split(/\r?\n/);
  const sections = [];
  let current = null;
  for (const line of lines) {
    const m = /^##\s+\[(.+?)\]\s*(?:—|–|-)?\s*(.*)$/.exec(line);
    if (m) {
      if (current) sections.push(current);
      current = { version: m[1].trim(), date: (m[2] || '').trim(), body: [] };
      continue;
    }
    if (current) current.body.push(line);
  }
  if (current) sections.push(current);
  return sections.slice(0, limit || 5).map(s => ({
    version: s.version,
    date: s.date,
    body: s.body.join('\n').trim()
  }));
}

export function changelogBodyToHtml(body, esc) {
  if (!body) return '';
  let html = '';
  let inList = false;
  const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
  const inline = text => esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
  body.split(/\r?\n/).forEach(raw => {
    const line = raw.trim();
    if (!line) { closeList(); return; }
    if (/^#{3,4}\s+/.test(line)) {
      closeList();
      html += '<div class="chlog-sub">' + inline(line.replace(/^#{3,4}\s+/, '')) + '</div>';
      return;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += '<li>' + inline(line.replace(/^[-*]\s+/, '')) + '</li>';
      return;
    }
    if (line === '---') { closeList(); return; }
    closeList();
    html += '<p>' + inline(line) + '</p>';
  });
  closeList();
  return html;
}
