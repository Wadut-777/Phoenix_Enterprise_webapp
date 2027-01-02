import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  Page, Service, Project, ProjectCategory, Industry, Blog, Testimonial, Client, Faq, Job,
  Enquiry, CareerApplication, WebsiteSettings, Menu, Notice, Tender, Subscriber, Vendor, liveFilter,
} from '../models/index.js';
import { SYSTEM_PAGES } from '../seed/systemPages.js';
import { verifyDocumentFile } from '../lib/media.js';
import { mailEnabled } from '../lib/mail.js';
import { newToken, sendConfirmation } from '../lib/alerts.js';

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const notFound = (res) => res.status(404).json({ error: 'Not found' });
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slugParam = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9-]/g, '');

// ---- Site-wide -----------------------------------------------------------
router.get('/site', wrap(async (_req, res) => {
  const [settings, menus] = await Promise.all([
    WebsiteSettings.findOne({ key: 'main' }).lean(),
    Menu.find().lean(),
  ]);
  res.json({
    settings: settings || {},
    menus: Object.fromEntries(menus.map((m) => [m.key, m.items])),
  });
}));

router.get('/pages/:slug', wrap(async (req, res) => {
  const slug = slugParam(req.params.slug);
  let page = await Page.findOne({ slug, ...liveFilter() }).select('-draft').lean();
  if (!page && Object.hasOwn(SYSTEM_PAGES, slug) && !(await Page.exists({ slug }))) {
    // Built-in listing pages are created on first use so they can be edited like any other page.
    const d = SYSTEM_PAGES[slug];
    await Page.updateOne({ slug }, { $setOnInsert: { slug, title: d.title, blocks: d.blocks, publishState: 'published' } }, { upsert: true });
    page = await Page.findOne({ slug, ...liveFilter() }).select('-draft').lean();
  }
  if (!page) return notFound(res);
  res.json(page);
}));

// ---- Services ------------------------------------------------------------
router.get('/services', wrap(async (_req, res) => {
  const items = await Service.find({ active: true }).sort({ order: 1 }).lean();
  res.json({ items });
}));

router.get('/services/:slug', wrap(async (req, res) => {
  const service = await Service.findOne({ slug: slugParam(req.params.slug), active: true }).lean();
  if (!service) return notFound(res);
  const [related, projects] = await Promise.all([
    Service.find({ slug: { $in: service.relatedServices || [] }, active: true }).sort({ order: 1 }).lean(),
    Project.find({ serviceSlugs: service.slug, ...liveFilter() }).sort({ order: 1 }).limit(3).populate('category').lean(),
  ]);
  res.json({ service, related, projects });
}));

// ---- Projects ------------------------------------------------------------
router.get('/project-categories', wrap(async (_req, res) => {
  res.json({ items: await ProjectCategory.find().sort({ order: 1 }).lean() });
}));

router.get('/projects', wrap(async (req, res) => {
  const { category, q, status, featured } = req.query;
  const limit = Math.min(Number(req.query.limit) || 24, 60);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filter = { ...liveFilter() };
  if (typeof category === 'string' && category) {
    const cat = await ProjectCategory.findOne({ slug: slugParam(category) }).lean();
    filter.category = cat ? cat._id : null;
  }
  if (status === 'Completed' || status === 'Ongoing') filter.projectStatus = status;
  if (featured === 'true') filter.featured = true;
  if (typeof q === 'string' && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 60)), 'i');
    filter.$and = [{ $or: [{ title: rx }, { summary: rx }, { client: rx }, { location: rx }] }];
  }
  const [items, total] = await Promise.all([
    Project.find(filter).sort({ order: 1, completionDate: -1 }).skip((page - 1) * limit).limit(limit).populate('category').lean(),
    Project.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit });
}));

router.get('/projects/:slug', wrap(async (req, res) => {
  const project = await Project.findOne({ slug: slugParam(req.params.slug), ...liveFilter() }).populate('category').lean();
  if (!project) return notFound(res);
  const [services, related] = await Promise.all([
    Service.find({ slug: { $in: project.serviceSlugs || [] }, active: true }).sort({ order: 1 }).lean(),
    Project.find({ _id: { $ne: project._id }, category: project.category?._id, ...liveFilter() }).limit(3).populate('category').lean(),
  ]);
  res.json({ project, services, related });
}));

// ---- Industries ----------------------------------------------------------
router.get('/industries', wrap(async (_req, res) => {
  res.json({ items: await Industry.find({ active: true }).sort({ order: 1 }).lean() });
}));

router.get('/industries/:slug', wrap(async (req, res) => {
  const industry = await Industry.findOne({ slug: slugParam(req.params.slug), active: true }).lean();
  if (!industry) return notFound(res);
  const [services, projects] = await Promise.all([
    Service.find({ slug: { $in: industry.serviceSlugs || [] }, active: true }).sort({ order: 1 }).lean(),
    Project.find({ industrySlug: industry.slug, ...liveFilter() }).limit(6).populate('category').lean(),
  ]);
  res.json({ industry, services, projects });
}));

// ---- Blog / news ---------------------------------------------------------
router.get('/blogs', wrap(async (req, res) => {
  const filter = { ...liveFilter() };
  if (req.query.type === 'news' || req.query.type === 'insight') filter.type = req.query.type;
  const items = await Blog.find(filter).select('-content -articleImages -gallery').sort({ featured: -1, publishedAt: -1 }).limit(50).lean();
  res.json({ items });
}));

router.get('/blogs/:slug', wrap(async (req, res) => {
  const post = await Blog.findOne({ slug: slugParam(req.params.slug), ...liveFilter() }).lean();
  if (!post) return notFound(res);
  // Related stories: same section, most shared tags first, then newest.
  const pool = await Blog.find({ ...liveFilter(), type: post.type, _id: { $ne: post._id } })
    .select('slug title type excerpt coverImage coverAlt publishedAt tags').sort({ publishedAt: -1 }).limit(40).lean();
  const mine = new Set((post.tags || []).map((t) => String(t).toLowerCase()));
  const score = (b) => (b.tags || []).filter((t) => mine.has(String(t).toLowerCase())).length;
  const related = pool.map((b, i) => ({ b, i, s: score(b) })).sort((x, y) => y.s - x.s || x.i - y.i).slice(0, 3).map((x) => x.b);
  res.json({ ...post, related });
}));

// ---- Notices & tenders ---------------------------------------------------
const noticeLive = () => ({
  $and: [liveFilter(), { $or: [{ expiryDate: null }, { expiryDate: { $exists: false } }, { expiryDate: { $gte: new Date() } }] }],
});
// An open tender whose closing date has passed is presented as closed.
const tenderView = (t) => ({
  ...t,
  effectiveStatus: t.status === 'open' && t.closingDate && new Date(t.closingDate) < new Date() ? 'closed' : t.status,
});

router.get('/notices', wrap(async (req, res) => {
  const filter = noticeLive();
  if (typeof req.query.category === 'string' && req.query.category) filter.category = req.query.category.slice(0, 60);
  if (req.query.pinned === '1') filter.pinned = true;
  const limit = Math.min(100, Math.max(1, +req.query.limit || 50));
  const items = await Notice.find(filter).select('-content').sort({ pinned: -1, noticeDate: -1 }).limit(limit).lean();
  const categories = await Notice.distinct('category', noticeLive());
  res.json({ items, categories });
}));

router.get('/notices/:slug', wrap(async (req, res) => {
  const n = await Notice.findOne({ slug: slugParam(req.params.slug), ...noticeLive() }).lean();
  if (!n) return notFound(res);
  res.json(n);
}));

router.get('/tenders', wrap(async (req, res) => {
  const filter = liveFilter();
  const limit = Math.min(100, Math.max(1, +req.query.limit || 50));
  let items = (await Tender.find(filter).select('-content').sort({ publishedAt: -1 }).limit(200).lean()).map(tenderView);
  const want = req.query.status;
  if (want === 'open') items = items.filter((t) => t.effectiveStatus === 'open');
  else if (want === 'closed') items = items.filter((t) => t.effectiveStatus !== 'open');
  // Open tenders first, nearest closing date first; the rest newest first.
  items.sort((a, b) => {
    const ao = a.effectiveStatus === 'open', bo = b.effectiveStatus === 'open';
    if (ao !== bo) return ao ? -1 : 1;
    if (ao) return (new Date(a.closingDate || 8.64e15)) - (new Date(b.closingDate || 8.64e15));
    return new Date(b.publishedAt) - new Date(a.publishedAt);
  });
  res.json({ items: items.slice(0, limit) });
}));

router.get('/tenders/:slug', wrap(async (req, res) => {
  const t = await Tender.findOne({ slug: slugParam(req.params.slug), ...liveFilter() }).lean();
  if (!t) return notFound(res);
  res.json(tenderView(t));
}));

// ---- Misc content --------------------------------------------------------
router.get('/testimonials', wrap(async (_req, res) => {
  res.json({ items: await Testimonial.find({ active: true }).sort({ order: 1 }).lean() });
}));
router.get('/clients', wrap(async (_req, res) => {
  res.json({ items: await Client.find({ active: true }).sort({ order: 1 }).lean() });
}));
router.get('/faqs', wrap(async (_req, res) => {
  res.json({ items: await Faq.find({ active: true }).sort({ group: 1, order: 1 }).lean() });
}));

// ---- Careers -------------------------------------------------------------
const openJobs = () => ({
  active: true,
  $or: [{ closingDate: { $exists: false } }, { closingDate: null }, { closingDate: { $gte: new Date() } }],
});
router.get('/jobs', wrap(async (_req, res) => {
  res.json({ items: await Job.find(openJobs()).sort({ createdAt: -1 }).lean() });
}));
router.get('/jobs/:slug', wrap(async (req, res) => {
  const job = await Job.findOne({ slug: slugParam(req.params.slug), ...openJobs() }).lean();
  if (!job) return notFound(res);
  res.json(job);
}));

// ---- Form submissions ----------------------------------------------------
const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again later.' },
});

const clean = (max) => z.string().trim().max(max);
const enquirySchema = z.object({
  name: clean(120).min(2),
  email: clean(200).email(),
  phone: clean(40).optional().default(''),
  company: clean(160).optional().default(''),
  service: clean(160).optional().default(''),
  message: clean(4000).min(10),
  source: clean(160).optional().default(''),
  website: z.string().optional().default(''), // honeypot
});

router.post('/enquiries', formLimiter, wrap(async (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields: parsed.error.flatten().fieldErrors });
  }
  const { website, ...data } = parsed.data;
  // Honeypot: bots fill hidden fields. Pretend success without storing.
  if (website) return res.status(201).json({ ok: true });
  await Enquiry.create({ ...data, ip: req.ip, userAgent: String(req.get('user-agent') || '').slice(0, 300) });
  res.status(201).json({ ok: true });
}));

// ---- Email subscriptions (double opt-in) ----------------------------------
const subscribeSchema = z.object({
  email: clean(200).email(),
  topics: z.array(z.enum(['notices', 'tenders'])).min(1).max(2),
  website: z.string().optional().default(''), // honeypot
});

router.post('/subscribers', formLimiter, wrap(async (req, res) => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email and choose at least one topic.' });
  const { email, topics, website } = parsed.data;
  if (website) return res.status(201).json({ ok: true, emailed: false });
  const addr = email.toLowerCase();
  let sub = await Subscriber.findOne({ email: addr }).select('+token');
  let emailed = false;
  // Never reveal whether an address is already subscribed: every case returns the same shape.
  if (!sub) sub = await Subscriber.create({ email: addr, topics, token: newToken() });
  else if (!sub.confirmed) { sub.topics = topics; await sub.save(); }
  if (!sub.confirmed && mailEnabled() && (!sub.confirmSentAt || Date.now() - sub.confirmSentAt.getTime() > 10 * 60 * 1000)) {
    try { await sendConfirmation(sub); emailed = true; } catch (e) { console.error(`Confirmation email failed: ${e.message}`); }
  }
  res.status(201).json({ ok: true, emailed });
}));

const htmlPage = (title, msg) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#1b1d1f"><h1 style="font-size:1.5rem">${title}</h1><p>${msg}</p><p><a href="/" style="color:#c2410c">Back to the website</a></p></body></html>`;
const tokenOf = (req) => (/^[a-f0-9]{48}$/.test(String(req.query.token || '')) ? String(req.query.token) : null);

router.get('/subscribers/confirm', wrap(async (req, res) => {
  const token = tokenOf(req);
  const sub = token && (await Subscriber.findOneAndUpdate({ token }, { confirmed: true, confirmedAt: new Date() }));
  res.status(sub ? 200 : 400).type('html').send(sub ? htmlPage('Subscription confirmed', 'Thank you. You will receive an email when new notices or tenders are published.') : htmlPage('Link not valid', 'This confirmation link is invalid or has expired.'));
}));

router.get('/subscribers/unsubscribe', wrap(async (req, res) => {
  const token = tokenOf(req);
  const sub = token && (await Subscriber.findOneAndDelete({ token }));
  res.status(sub ? 200 : 400).type('html').send(sub ? htmlPage('Unsubscribed', 'You will not receive any more emails from us.') : htmlPage('Link not valid', 'This link is invalid, or you have already unsubscribed.'));
}));

const resumeDir = path.join(process.env.UPLOAD_DIR || './uploads', 'resumes');
fs.mkdirSync(resumeDir, { recursive: true });
const allowedResume = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};
const upload = multer({
  storage: multer.diskStorage({
    destination: resumeDir,
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(allowedResume[ext]?.includes(file.mimetype) ? null : new Error('Resume must be a PDF, DOC or DOCX file.'), true);
  },
});

const applySchema = z.object({
  jobSlug: clean(120).optional().default(''),
  name: clean(120).min(2),
  email: clean(200).email(),
  phone: clean(40).optional().default(''),
  coverNote: clean(3000).optional().default(''),
  website: z.string().optional().default(''),
});

const newRef = (prefix) => `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

router.post('/careers/apply', formLimiter, upload.single('resume'), wrap(async (req, res) => {
  const discard = () => req.file && fs.unlink(req.file.path, () => {});
  const parsed = applySchema.safeParse(req.body);
  if (!parsed.success) {
    discard();
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields: parsed.error.flatten().fieldErrors });
  }
  if (!req.file) return res.status(400).json({ error: 'Please attach your resume.' });
  if (parsed.data.website) { discard(); return res.status(201).json({ ok: true }); }
  if (!(await verifyDocumentFile(req.file))) { discard(); return res.status(400).json({ error: 'The resume file is not a valid PDF, DOC or DOCX.' }); }
  const job = parsed.data.jobSlug ? await Job.findOne({ slug: slugParam(parsed.data.jobSlug) }).lean() : null;
  const reference = newRef('PE');
  await CareerApplication.create({
    job: job?._id,
    jobTitle: job?.title || 'Talent pool (general application)',
    talentPool: !job,
    reference,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    coverNote: parsed.data.coverNote,
    resume: {
      filename: req.file.filename,
      originalName: req.file.originalname.slice(0, 200),
      mimeType: req.file.mimetype,
      size: req.file.size,
    },
    ip: req.ip,
  });
  res.status(201).json({ ok: true, reference });
}));

// Applicants check progress with the reference they were given plus their email. Only a friendly status is returned.
const STATUS_LABEL = {
  new: 'Received', reviewed: 'Under review', shortlisted: 'Shortlisted', interview: 'Interview stage', selected: 'Selected', rejected: 'Not progressing',
};
router.post('/careers/status', formLimiter, wrap(async (req, res) => {
  const ref = String(req.body?.reference || '').trim().toUpperCase().slice(0, 30);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 200);
  const found = ref ? await CareerApplication.findOne({ reference: ref }).select('status jobTitle email createdAt updatedAt').lean() : null;
  const app = found && found.email.trim().toLowerCase() === email ? found : null;
  if (!app) return res.status(404).json({ error: 'No application matches that reference and email.' });
  res.json({ status: STATUS_LABEL[app.status] || 'Received', jobTitle: app.jobTitle, receivedAt: app.createdAt, updatedAt: app.updatedAt });
}));

// ---- Vendor registration -----------------------------------------------------
const vendorDir = path.join(process.env.UPLOAD_DIR || './uploads', 'vendors');
fs.mkdirSync(vendorDir, { recursive: true });
const vendorUpload = multer({
  storage: multer.diskStorage({
    destination: vendorDir,
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(allowedResume[ext]?.includes(file.mimetype) ? null : new Error('Documents must be PDF, DOC or DOCX files.'), true);
  },
});

const vendorSchema = z.object({
  company: clean(200).min(2),
  contactName: clean(120).min(2),
  email: clean(200).email(),
  phone: clean(40).optional().default(''),
  address: clean(500).optional().default(''),
  registrationNo: clean(100).optional().default(''),
  categories: clean(500).optional().default(''), // comma separated
  experience: clean(3000).optional().default(''),
  website: z.string().optional().default(''),
});

router.post('/vendors/register', formLimiter, vendorUpload.array('documents', 5), wrap(async (req, res) => {
  const files = req.files || [];
  const discard = () => files.forEach((f) => fs.unlink(f.path, () => {}));
  const parsed = vendorSchema.safeParse(req.body);
  if (!parsed.success) {
    discard();
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields: parsed.error.flatten().fieldErrors });
  }
  if (parsed.data.website) { discard(); return res.status(201).json({ ok: true }); }
  for (const f of files) {
    if (!(await verifyDocumentFile(f))) { discard(); return res.status(400).json({ error: `"${f.originalname.slice(0, 60)}" is not a valid PDF, DOC or DOCX file.` }); }
  }
  const { website, categories, ...rest } = parsed.data;
  const reference = newRef('VR');
  await Vendor.create({
    ...rest, reference,
    categories: categories.split(',').map((c) => c.trim()).filter(Boolean).slice(0, 15),
    documents: files.map((f) => ({ label: f.originalname.slice(0, 120), filename: f.filename, originalName: f.originalname.slice(0, 200), mimeType: f.mimetype, size: f.size })),
    ip: req.ip,
  });
  res.status(201).json({ ok: true, reference });
}));

export default router;
