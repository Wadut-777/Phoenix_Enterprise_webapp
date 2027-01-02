// Bot-facing HTML for crawlers and link previews (Facebook, WhatsApp, LinkedIn, Google, Bing ...).
// The real site is a single-page app; this gives crawlers titles, descriptions, Open Graph tags,
// structured data and the page text without needing to run JavaScript. It only ever renders live content.
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const HEADING_KEYS = new Set(['headline', 'heading', 'title']);
const TEXT_KEYS = new Set(['eyebrow', 'subheadline', 'intro', 'text', 'body', 'statement', 'quote', 'description', 'caption', 'question', 'answer', 'role', 'value', 'label', 'content']);

/** Pulls readable text from page blocks. Custom HTML blocks and hidden blocks are skipped. */
export function collectText(blocks, now = Date.now()) {
  const out = [];
  const seen = new Set();
  const push = (tag, text) => {
    const t = String(text).replace(/\s+/g, ' ').trim();
    if (!t || t.length > 2000 || seen.has(t) || out.length >= 300) return;
    seen.add(t);
    out.push({ tag, text: t });
  };
  const walk = (v, key) => {
    if (typeof v === 'string') {
      if (HEADING_KEYS.has(key)) push('h2', v);
      else if (TEXT_KEYS.has(key)) push('p', v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  for (const b of blocks || []) {
    if (!b || b.type === 'html') continue;
    const st = b.style || {};
    if ((st.showFrom && new Date(st.showFrom).getTime() > now) || (st.showUntil && new Date(st.showUntil).getTime() < now)) continue;
    walk(b.props, '');
  }
  return out;
}

const abs = (site, u) => (!u ? '' : /^https?:\/\//i.test(u) ? u : `${site}${u.startsWith('/') ? '' : '/'}${u}`);
const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

/**
 * @param {object} o  { site, path, title, description, image, type, noIndex, canonical, jsonLd, body: [{tag,text}], links: [{href,label}], settings }
 */
export function renderDocument(o) {
  const site = o.site || '';
  const company = o.settings?.company?.name || '';
  const suffix = o.settings?.seoDefaults?.titleSuffix || (company ? ` | ${company}` : '');
  const title = o.title ? `${o.title}${o.isHome ? '' : suffix}` : company;
  const description = (o.description || o.settings?.seoDefaults?.description || '').slice(0, 300);
  const image = abs(site, o.image || o.settings?.seoDefaults?.ogImage || '');
  const url = o.canonical || `${site}${o.path === '/' ? '' : o.path}` || '/';
  const body = (o.body || []).map((b) => `<${b.tag}>${esc(b.text)}</${b.tag}>`).join('\n');
  const links = (o.links || []).length
    ? `<ul>${o.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('')}</ul>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">` : ''}
<link rel="canonical" href="${esc(url)}">
${o.noIndex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta property="og:type" content="${esc(o.type || 'website')}">
<meta property="og:title" content="${esc(o.title || company)}">
${description ? `<meta property="og:description" content="${esc(description)}">` : ''}
<meta property="og:url" content="${esc(url)}">
${company ? `<meta property="og:site_name" content="${esc(company)}">` : ''}
${image ? `<meta property="og:image" content="${esc(image)}">\n<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
${o.jsonLd ? `<script type="application/ld+json">${safeJson(o.jsonLd)}</script>` : ''}
</head>
<body>
<header><p>${esc(company)}</p></header>
<main>
<h1>${esc(o.title || company)}</h1>
${o.intro ? `<p>${esc(o.intro)}</p>` : ''}
${body}
${links}
</main>
</body>
</html>`;
}

export function organizationJsonLd(site, settings) {
  const c = settings?.company || {};
  if (!c.name) return undefined;
  const sameAs = (settings?.social || []).map((s) => s.url).filter((u) => /^https?:\/\//i.test(u || ''));
  return {
    '@context': 'https://schema.org', '@type': 'Organization', name: c.name, url: site || undefined,
    ...(c.logo ? { logo: abs(site, c.logo) } : {}), ...(c.about ? { description: c.about } : {}),
    ...(settings?.contact?.phones?.[0] ? { telephone: settings.contact.phones[0] } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}
