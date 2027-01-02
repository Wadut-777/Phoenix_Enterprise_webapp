import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Page, Service, Project, Industry, Blog, Job, Notice, Tender, WebsiteSettings, liveFilter } from '../models/index.js';
import { collectText, organizationJsonLd, renderDocument } from '../lib/prerender.js';

const router = Router();
router.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

const site = () => (process.env.SITE_URL || '').replace(/\/$/, '');
const openJobs = () => ({ active: true, $or: [{ closingDate: { $exists: false } }, { closingDate: null }, { closingDate: { $gte: new Date() } }] });
// Built per request so date-based filters are never stale.
const LISTS = {
  services: [Service, (x) => ({ href: `/services/${x.slug}`, label: x.title }), { active: true }],
  industries: [Industry, (x) => ({ href: `/industries/${x.slug}`, label: x.title }), { active: true }],
  projects: [Project, (x) => ({ href: `/projects/${x.slug}`, label: x.title }), liveFilter()],
  careers: [Job, (x) => ({ href: `/careers/${x.slug}`, label: x.title }), null],
  news: [Blog, (x) => ({ href: `/news/${x.slug}`, label: x.title }), { ...liveFilter(), type: 'news' }],
  insights: [Blog, (x) => ({ href: `/insights/${x.slug}`, label: x.title }), { ...liveFilter(), type: 'insight' }],
  notices: [Notice, (x) => ({ href: `/notices/${x.slug}`, label: x.title }), liveFilter()],
  tenders: [Tender, (x) => ({ href: `/tenders/${x.slug}`, label: x.title }), liveFilter()],
};
const lines = (a) => (a || []).map((t) => ({ tag: 'p', text: t }));
const notFound = (res, settings) => res.status(404).type('html').send(renderDocument({ site: site(), path: '/', title: 'Page not found', noIndex: true, settings }));

router.get('/*', async (req, res, next) => {
  try {
    const settings = (await WebsiteSettings.findOne({ key: 'main' }).lean()) || {};
    const parts = req.path.split('/').filter(Boolean);
    if (parts.length > 2 || parts.some((p) => !/^[a-z0-9-]{1,120}$/i.test(p))) return notFound(res, settings);
    const path = `/${parts.join('/')}`;
    const [a, b] = parts.map((p) => p.toLowerCase());
    let doc;

    if (!b) {
      const slug = a || 'home';
      const page = await Page.findOne({ slug, ...liveFilter() }).select('-draft').lean();
      if (!page || page.template === 'section') return notFound(res, settings);
      const links = LISTS[slug]
        ? (await LISTS[slug][0].find(LISTS[slug][2] ?? openJobs()).select('slug title').sort({ updatedAt: -1 }).limit(60).lean()).map(LISTS[slug][1])
        : [];
      doc = {
        path: path === '/' ? '/' : path, title: page.title, isHome: slug === 'home', description: page.seo?.metaDescription,
        image: page.seo?.ogImage, noIndex: page.seo?.noIndex, canonical: page.seo?.canonicalUrl,
        body: collectText(page.blocks), links, jsonLd: slug === 'home' ? organizationJsonLd(site(), settings) : undefined,
      };
      if (page.seo?.metaTitle) { doc.title = page.seo.metaTitle; doc.isHome = true; }
    } else {
      let item; let kind = a;
      if (a === 'services') item = await Service.findOne({ slug: b, active: true }).lean();
      else if (a === 'industries') item = await Industry.findOne({ slug: b, active: true }).lean();
      else if (a === 'projects') item = await Project.findOne({ slug: b, ...liveFilter() }).lean();
      else if (a === 'careers') item = await Job.findOne({ slug: b, ...openJobs() }).lean();
      else if (a === 'news' || a === 'insights') item = await Blog.findOne({ slug: b, type: a === 'news' ? 'news' : 'insight', ...liveFilter() }).lean();
      else if (a === 'notices') item = await Notice.findOne({ slug: b, ...liveFilter() }).lean();
      else if (a === 'tenders') item = await Tender.findOne({ slug: b, ...liveFilter() }).lean();
      else kind = '';
      if (!item) return notFound(res, settings);
      const text = item.content || item.description || item.overview || item.body || [];
      doc = {
        path, title: item.seo?.metaTitle || item.title, isHome: !!item.seo?.metaTitle,
        description: item.seo?.metaDescription || item.summary || item.excerpt || item.shortDescription,
        image: item.seo?.ogImage || item.coverImage || item.image, noIndex: item.seo?.noIndex, canonical: item.seo?.canonicalUrl,
        type: kind === 'news' || kind === 'insights' ? 'article' : 'website',
        intro: item.summary || item.excerpt,
        body: lines((Array.isArray(text) ? text : [text]).filter((l) => !/^\s*\[\[image\s+\d+\]\]\s*$/i.test(String(l)))),
        jsonLd: kind === 'insights' || kind === 'news'
          ? { '@context': 'https://schema.org', '@type': 'Article', headline: item.title, ...(item.author ? { author: { '@type': 'Person', name: item.author } } : {}), ...(item.publishedAt ? { datePublished: new Date(item.publishedAt).toISOString() } : {}) }
          : kind === 'services' ? { '@context': 'https://schema.org', '@type': 'Service', name: item.title, ...(settings.company?.name ? { provider: { '@type': 'Organization', name: settings.company.name } } : {}) } : undefined,
      };
    }
    res.set('Cache-Control', 'public, max-age=300').type('html').send(renderDocument({ site: site(), settings, ...doc }));
  } catch (e) { next(e); }
});

export default router;
