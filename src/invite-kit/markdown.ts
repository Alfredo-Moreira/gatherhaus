/**
 * The host's description, as safe HTML. Supports the subset the event form offers: paragraphs
 * (blank lines), line breaks, **bold** and *italics*. Everything is escaped first, so no markup
 * from the text itself survives.
 */
export function renderDescription(markdown: string): string {
  const escaped = markdown
    .replace(/\r\n?/g, '\n')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  if (!escaped) return '';
  return escaped
    .split(/\n{2,}/)
    .map((paragraph) =>
      paragraph
        .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*(?=\S)(.+?)(?<=\S)\*(?!\*)/g, '$1<em>$2</em>')
        .replace(/\n/g, '<br>'),
    )
    .map((paragraph) => `<p>${paragraph}</p>`)
    .join('');
}
