import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { seoFields, type Field } from '../lib/blockDefs';
import { Badge, fmtDate, stateTone } from './ui';
import { TemplateButton } from './TemplateButton';
import { ApproveButton, MailStatus } from './Approval';

export type Cfg = {
  endpoint: string;
  title: string;
  singular: string;
  perm: string;
  fields: Field[];
  defaults?: Record<string, any>;
  columns: { label: string; render: (i: any) => ReactNode }[];
  versioned?: boolean;
  duplicable?: boolean;
  canCreate?: boolean;
  canDelete?: boolean;
  filter?: { key: string; label: string; options: { value: string; label: string }[] };
  rowActions?: (i: any) => ReactNode;
  help?: string;
  /** Fixed query parameters added to every list request. */
  params?: Record<string, string>;
  toolbar?: ReactNode;
};

const text = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, type: 'text', ...extra });
const order: Field = { key: 'order', label: 'Display order (lower comes first)', type: 'number' };
const active: Field = { key: 'active', label: 'Active (visible on the website)', type: 'bool' };
const publish: Field[] = [
  { key: 'publishState', label: 'Status', type: 'select', options: [{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft (hidden)' }, { value: 'scheduled', label: 'Scheduled' }] },
  { key: 'publishAt', label: 'Publish at (for scheduled)', type: 'datetime' },
];
/** For content that needs an administrator's approval before going live. */
const publishReview: Field[] = [
  { key: 'publishState', label: 'Status', type: 'select', help: 'Editors who are not administrators: choosing Published or Scheduled sends the item for approval.', options: [{ value: 'published', label: 'Published' }, { value: 'in_review', label: 'Awaiting approval' }, { value: 'draft', label: 'Draft (hidden)' }, { value: 'scheduled', label: 'Scheduled' }] },
  { key: 'publishAt', label: 'Publish at (for scheduled)', type: 'datetime' },
];
const alertField: Field = { key: 'sendAlert', label: 'Email subscribers when this goes live', type: 'bool', help: 'Sent once to confirmed subscribers, after the item is live. Needs email to be set up on the server.' };
const seo: Field = { key: 'seo', label: 'SEO', type: 'group', fields: seoFields };
const slug = text('slug', 'URL slug', { help: 'Used in the page address. Leave blank to generate from the title.' });
const state = (i: any) => <Badge tone={stateTone(i.publishState)}>{i.publishState}</Badge>;
const activeBadge = (i: any) => (i.active ? <Badge tone="green">Active</Badge> : <Badge>Hidden</Badge>);

const icons = ['building', 'factory', 'ruler', 'warehouse', 'bolt', 'shield', 'signal', 'gauge', 'wrench', 'users'].map((v) => ({ value: v, label: v }));

export const resources: Record<string, Cfg> = {
  pages: {
    endpoint: 'pages', title: 'Pages', singular: 'page', perm: 'content', versioned: true, duplicable: true,
    help: 'Page content is edited visually. Use “Edit visually” to open the live editor.',
    defaults: { publishState: 'draft', showInNav: false },
    toolbar: <TemplateButton />,
    fields: [text('title', 'Title'), slug, { key: 'showInNav', label: 'Show in navigation menu', type: 'bool' }, ...publish, seo],
    columns: [
      { label: 'Title', render: (i) => <strong>{i.title}</strong> },
      { label: 'URL', render: (i) => <code className="text-xs">/{i.slug === 'home' ? '' : i.slug}</code> },
      { label: 'Status', render: (i) => <span className="space-x-1">{state(i)}{i.hasDraft && <Badge tone="amber">Unpublished changes</Badge>}</span> },
      { label: 'Updated', render: (i) => fmtDate(i.updatedAt) },
    ],
    filter: { key: 'publishState', label: 'Status', options: [{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }, { value: 'scheduled', label: 'Scheduled' }] },
    rowActions: (i) => <Link className="font-semibold text-ember" to={`${i.slug === 'home' ? '/' : `/${i.slug}`}?edit=1`}>Edit visually</Link>,
  },
  sections: {
    endpoint: 'pages', title: 'Reusable sections', singular: 'section', perm: 'content', canCreate: false, params: { template: 'section' },
    help: 'Sections saved from the visual editor (select a block, then “Save as reusable section”). Pages that use one always show its latest version. Open one visually to change it everywhere.',
    fields: [text('title', 'Name')],
    columns: [
      { label: 'Name', render: (i) => <strong>{i.title}</strong> },
      { label: 'Updated', render: (i) => fmtDate(i.updatedAt) },
    ],
    rowActions: (i) => <Link className="font-semibold text-ember" to={`/${i.slug}?edit=1`}>Edit visually</Link>,
  },
  services: {
    endpoint: 'services', title: 'Services', singular: 'service', perm: 'content', versioned: true, duplicable: true,
    defaults: { active: true, icon: 'building', order: 0 },
    fields: [
      text('title', 'Title'), slug, { key: 'icon', label: 'Icon', type: 'select', options: icons },
      { key: 'summary', label: 'Short summary', type: 'textarea' }, { key: 'heroImage', label: 'Hero image', type: 'image' },
      { key: 'intro', label: 'Introduction (paragraphs)', type: 'paras' },
      { key: 'scope', label: 'Scope of services', type: 'lines' }, { key: 'capabilities', label: 'Key capabilities', type: 'lines' },
      { key: 'methodology', label: 'Execution methodology', type: 'list', itemLabel: 'Step', fields: [text('title', 'Title'), { key: 'text', label: 'Text', type: 'textarea' }] },
      { key: 'relatedServices', label: 'Related services', type: 'multiref', source: 'services', valueKey: 'slug', labelKey: 'title' },
      order, active, seo,
    ],
    columns: [{ label: 'Title', render: (i) => <strong>{i.title}</strong> }, { label: 'Status', render: activeBadge }, { label: 'Order', render: (i) => i.order }],
  },
  projects: {
    endpoint: 'projects', title: 'Projects', singular: 'project', perm: 'projects', versioned: true, duplicable: true,
    defaults: { publishState: 'published', projectStatus: 'Completed', featured: false, order: 0 },
    fields: [
      text('title', 'Title'), slug,
      { key: 'category', label: 'Category', type: 'ref', source: 'project-categories', valueKey: '_id', labelKey: 'name' },
      { key: 'serviceSlugs', label: 'Services delivered', type: 'multiref', source: 'services', valueKey: 'slug', labelKey: 'title' },
      { key: 'industrySlug', label: 'Industry', type: 'ref', source: 'industries', valueKey: 'slug', labelKey: 'name' },
      text('client', 'Client name'), text('location', 'Location'),
      { key: 'latitude', label: 'Map latitude (optional)', type: 'number', help: 'Decimal degrees, e.g. 26.1445. Used by the Project map block.' },
      { key: 'longitude', label: 'Map longitude (optional)', type: 'number', help: 'Decimal degrees, e.g. 91.7362.' },
      { key: 'projectStatus', label: 'Project status', type: 'select', options: [{ value: 'Completed', label: 'Completed' }, { value: 'Ongoing', label: 'Ongoing' }] },
      { key: 'completionDate', label: 'Completion date', type: 'date' },
      { key: 'summary', label: 'Short summary', type: 'textarea' },
      { key: 'description', label: 'Description (paragraphs)', type: 'paras' },
      { key: 'scope', label: 'Project scope', type: 'lines' },
      { key: 'challenge', label: 'Case study: the challenge (paragraphs)', type: 'paras' },
      { key: 'solution', label: 'Case study: our solution (paragraphs)', type: 'paras' },
      { key: 'outcome', label: 'Case study: the outcome (paragraphs)', type: 'paras' },
      { key: 'facts', label: 'Extra project facts (shown beside the project)', type: 'list', itemLabel: 'Fact', fields: [text('label', 'Label'), text('value', 'Value')] },
      { key: 'coverImage', label: 'Cover image', type: 'image' },
      { key: 'gallery', label: 'Photo gallery', type: 'list', itemLabel: 'Photo', fields: [{ key: 'url', label: 'Image', type: 'image' }, text('alt', 'Alt text')] },
      { key: 'beforeAfter', label: 'Before and after', type: 'list', itemLabel: 'Pair', fields: [{ key: 'before', label: 'Before', type: 'image' }, { key: 'after', label: 'After', type: 'image' }, text('caption', 'Caption')] },
      { key: 'featured', label: 'Featured on the home page', type: 'bool' },
      { key: 'isPlaceholder', label: 'Sample content (shows a “sample” notice)', type: 'bool' },
      order, ...publish, seo,
    ],
    columns: [
      { label: 'Title', render: (i) => <strong>{i.title}</strong> },
      { label: 'Category', render: (i) => i.category?.name || '' },
      { label: 'Project', render: (i) => <Badge tone={stateTone(i.projectStatus)}>{i.projectStatus}</Badge> },
      { label: 'Visibility', render: (i) => <span className="space-x-1">{state(i)}{i.isPlaceholder && <Badge tone="amber">Sample</Badge>}</span> },
    ],
    filter: { key: 'projectStatus', label: 'Project status', options: [{ value: 'Completed', label: 'Completed' }, { value: 'Ongoing', label: 'Ongoing' }] },
  },
  'project-categories': {
    endpoint: 'project-categories', title: 'Project categories', singular: 'category', perm: 'projects', defaults: { order: 0 },
    fields: [text('name', 'Name'), slug, order],
    columns: [{ label: 'Name', render: (i) => <strong>{i.name}</strong> }, { label: 'Slug', render: (i) => <code className="text-xs">{i.slug}</code> }, { label: 'Order', render: (i) => i.order }],
  },
  industries: {
    endpoint: 'industries', title: 'Industries', singular: 'industry', perm: 'content', versioned: true, defaults: { active: true, order: 0 },
    fields: [
      text('name', 'Name'), slug, { key: 'summary', label: 'Short summary', type: 'textarea' }, { key: 'image', label: 'Image', type: 'image' },
      { key: 'intro', label: 'Introduction (paragraphs)', type: 'paras' }, { key: 'capabilities', label: 'Capabilities', type: 'lines' },
      { key: 'serviceSlugs', label: 'Related services', type: 'multiref', source: 'services', valueKey: 'slug', labelKey: 'title' },
      order, active, seo,
    ],
    columns: [{ label: 'Name', render: (i) => <strong>{i.name}</strong> }, { label: 'Status', render: activeBadge }, { label: 'Order', render: (i) => i.order }],
  },
  blogs: {
    rowActions: (i) => <ApproveButton item={i} endpoint="blogs" />,
    endpoint: 'blogs', title: 'News & insights', singular: 'post', perm: 'content', versioned: true, duplicable: true,
    defaults: { type: 'news', publishState: 'draft', publishedAt: new Date().toISOString() },
    fields: [
      text('title', 'Title'), slug, { key: 'type', label: 'Section', type: 'select', options: [{ value: 'news', label: 'News & updates' }, { value: 'insight', label: 'Insights (blog)' }] },
      { key: 'featured', label: 'Featured story', type: 'bool', help: 'Featured stories are shown large at the top of the news list.' },
      { key: 'excerpt', label: 'Excerpt', type: 'textarea' }, { key: 'coverImage', label: 'Cover image', type: 'image' },
      text('coverAlt', 'Cover image description (alt text)', { help: 'Describes the photo for screen readers and search engines.' }), text('coverCaption', 'Cover image caption (optional)'),
      text('author', 'Author'),
      { key: 'content', label: 'Content (paragraphs)', type: 'paras', help: 'Start a paragraph with "## " for a sub-heading or "- " for a bullet. To place a photo from "Photos inside the article" below, write [[image 1]] (or 2, 3 …) as its own paragraph.' },
      { key: 'articleImages', label: 'Photos inside the article', type: 'list', itemLabel: 'Photo', fields: [
        { key: 'image', label: 'Photo', type: 'image' }, text('alt', 'Description (alt text)'), text('caption', 'Caption (optional)'), { key: 'wide', label: 'Full width', type: 'bool' },
      ] },
      { key: 'gallery', label: 'Photo gallery at the end of the article', type: 'list', itemLabel: 'Photo', fields: [{ key: 'image', label: 'Photo', type: 'image' }, text('caption', 'Caption (optional)')] },
      { key: 'tags', label: 'Tags', type: 'tags', help: 'Used for related stories.' }, { key: 'publishedAt', label: 'Publish date', type: 'datetime' }, ...publishReview, seo,
    ],
    columns: [
      { label: 'Title', render: (i) => <strong>{i.title}{i.featured ? ' ★' : ''}</strong> }, { label: 'Section', render: (i) => i.type },
      { label: 'Status', render: state }, { label: 'Date', render: (i) => fmtDate(i.publishedAt) },
    ],
    filter: { key: 'type', label: 'Section', options: [{ value: 'news', label: 'News' }, { value: 'insight', label: 'Insights' }] },
  },
  notices: {
    rowActions: (i) => <ApproveButton item={i} endpoint="notices" />,
    endpoint: 'notices', title: 'Notices', singular: 'notice', perm: 'content', versioned: true, duplicable: true,
    help: 'Pinned notices appear first and in the home-page notice strip. Set an expiry date to hide a notice automatically.',
    defaults: { category: 'General', publishState: 'published', noticeDate: new Date().toISOString(), pinned: false, important: false, attachments: [] },
    fields: [
      text('title', 'Title'), slug, text('category', 'Category', { help: 'For example General, Public notice, Safety, Holiday. Categories become filter buttons on the website.' }),
      { key: 'summary', label: 'Short summary', type: 'textarea' },
      { key: 'content', label: 'Notice text (paragraphs)', type: 'paras' },
      { key: 'attachments', label: 'Attachments (PDF, DOCX, XLSX)', type: 'list', itemLabel: 'Attachment', fields: [text('label', 'Label'), { key: 'url', label: 'File', type: 'file' }] },
      { key: 'noticeDate', label: 'Notice date', type: 'datetime' }, { key: 'expiryDate', label: 'Hide after (optional)', type: 'datetime' },
      { key: 'pinned', label: 'Pin to top', type: 'bool' }, { key: 'important', label: 'Mark as important', type: 'bool' },
      alertField, ...publishReview, seo,
    ],
    columns: [
      { label: 'Title', render: (i) => <strong>{i.title}{i.pinned ? ' 📌' : ''}</strong> }, { label: 'Category', render: (i) => i.category },
      { label: 'Status', render: state }, { label: 'Date', render: (i) => fmtDate(i.noticeDate) },
    ],
  },
  tenders: {
    rowActions: (i) => <ApproveButton item={i} endpoint="tenders" />,
    endpoint: 'tenders', title: 'Tenders', singular: 'tender', perm: 'content', versioned: true, duplicable: true,
    help: 'Open tenders show as closed automatically after the closing date. Upload tender documents in the Media library first, then attach them here.',
    defaults: { category: 'General', status: 'open', publishState: 'published', publishedAt: new Date().toISOString(), documents: [], corrigenda: [] },
    fields: [
      text('title', 'Title'), slug, text('tenderNo', 'Tender reference number'), text('category', 'Category'),
      { key: 'summary', label: 'Short summary', type: 'textarea' }, { key: 'content', label: 'Details (paragraphs)', type: 'paras' },
      { key: 'status', label: 'Status', type: 'select', options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'awarded', label: 'Awarded' }, { value: 'cancelled', label: 'Cancelled' }] },
      { key: 'publishedAt', label: 'Published on', type: 'datetime' }, { key: 'preBidDate', label: 'Pre-bid meeting (optional)', type: 'datetime' },
      { key: 'closingDate', label: 'Closing date & time', type: 'datetime' },
      text('estimatedValue', 'Estimated value (text)'), text('emd', 'EMD / bid security (text)'), text('location', 'Work location'),
      text('contactPerson', 'Contact person'), text('contactEmail', 'Contact email'),
      { key: 'outcomeNote', label: 'Outcome note (shown on the page, e.g. after award)', type: 'textarea' },
      { key: 'documents', label: 'Tender documents (PDF, DOCX, XLSX)', type: 'list', itemLabel: 'Document', fields: [text('label', 'Label'), { key: 'url', label: 'File', type: 'file' }] },
      { key: 'corrigenda', label: 'Corrigenda & updates', type: 'list', itemLabel: 'Update', fields: [text('title', 'Title'), { key: 'date', label: 'Date', type: 'date' }, { key: 'url', label: 'File (optional)', type: 'file' }] },
      alertField, ...publishReview, seo,
    ],
    columns: [
      { label: 'Title', render: (i) => <strong>{i.title}</strong> }, { label: 'Ref', render: (i) => i.tenderNo },
      { label: 'Status', render: (i) => <Badge tone={i.status === 'open' ? 'green' : 'grey'}>{i.status}</Badge> },
      { label: 'Closes', render: (i) => fmtDate(i.closingDate) }, { label: 'State', render: state },
    ],
    filter: { key: 'status', label: 'Status', options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'awarded', label: 'Awarded' }, { value: 'cancelled', label: 'Cancelled' }] },
  },
  subscribers: {
    endpoint: 'subscribers', title: 'Email subscribers', singular: 'subscriber', perm: 'enquiries', canCreate: false,
    toolbar: <MailStatus />,
    help: 'People who asked for email alerts. Only confirmed subscribers receive alerts; everyone is asked to confirm first.',
    fields: [text('email', 'Email'), { key: 'topics', label: 'Topics', type: 'tags', help: 'notices, tenders' }, { key: 'confirmed', label: 'Confirmed', type: 'bool' }],
    columns: [
      { label: 'Email', render: (i) => <strong>{i.email}</strong> }, { label: 'Topics', render: (i) => (i.topics || []).join(', ') },
      { label: 'Status', render: (i) => (i.confirmed ? <Badge tone="green">Confirmed</Badge> : <Badge tone="amber">Awaiting confirmation</Badge>) },
      { label: 'Joined', render: (i) => fmtDate(i.createdAt) },
    ],
  },
  testimonials: {
    endpoint: 'testimonials', title: 'Testimonials', singular: 'testimonial', perm: 'content', defaults: { active: true, order: 0 },
    help: 'Only add genuine testimonials from real clients, with their permission.',
    fields: [{ key: 'quote', label: 'Quote', type: 'textarea' }, text('author', 'Person'), text('role', 'Role'), text('company', 'Company'), order, active],
    columns: [{ label: 'Person', render: (i) => <strong>{i.author}</strong> }, { label: 'Company', render: (i) => i.company }, { label: 'Status', render: activeBadge }],
  },
  clients: {
    endpoint: 'clients', title: 'Client logos', singular: 'client', perm: 'content', defaults: { active: true, order: 0 },
    help: 'Only add clients you have permission to display.',
    fields: [text('name', 'Name'), { key: 'logo', label: 'Logo', type: 'image' }, text('url', 'Website (optional)'), order, active],
    columns: [{ label: 'Name', render: (i) => <strong>{i.name}</strong> }, { label: 'Visible', render: activeBadge }, { label: 'Order', render: (i) => i.order }],
  },
  faqs: {
    endpoint: 'faqs', title: 'FAQs', singular: 'FAQ', perm: 'content', defaults: { active: true, order: 0, group: 'General' },
    fields: [text('question', 'Question'), { key: 'answer', label: 'Answer', type: 'textarea' }, text('group', 'Group'), order, active],
    columns: [{ label: 'Question', render: (i) => <strong>{i.question}</strong> }, { label: 'Group', render: (i) => i.group }, { label: 'Status', render: activeBadge }],
  },
  jobs: {
    endpoint: 'jobs', title: 'Job openings', singular: 'job', perm: 'careers', duplicable: true, defaults: { active: true, employmentType: 'Full-time' },
    fields: [
      text('title', 'Job title'), slug, text('department', 'Department'), text('location', 'Location'), text('employmentType', 'Employment type'),
      { key: 'summary', label: 'Summary', type: 'textarea' }, { key: 'responsibilities', label: 'Responsibilities', type: 'lines' },
      { key: 'requirements', label: 'Requirements', type: 'lines' }, { key: 'closingDate', label: 'Closing date', type: 'date' }, active,
    ],
    columns: [{ label: 'Title', render: (i) => <strong>{i.title}</strong> }, { label: 'Location', render: (i) => i.location }, { label: 'Status', render: activeBadge }],
  },
  menus: {
    endpoint: 'menus', title: 'Navigation menus', singular: 'menu', perm: 'settings', versioned: true, canCreate: false, canDelete: false,
    help: 'The “header” menu drives the main navigation and its dropdown; “footer” drives the footer links. Changes apply on every page.',
    fields: [
      text('key', 'Menu', { readOnlyOnEdit: true }),
      { key: 'items', label: 'Links', type: 'list', itemLabel: 'Link', fields: [text('label', 'Label'), text('url', 'Link'), { key: 'children', label: 'Dropdown links', type: 'list', itemLabel: 'Dropdown link', fields: [text('label', 'Label'), text('url', 'Link')] }] },
    ],
    columns: [{ label: 'Menu', render: (i) => <strong>{i.key}</strong> }, { label: 'Links', render: (i) => i.items?.length ?? 0 }],
  },
  users: {
    endpoint: 'users', title: 'Users & roles', singular: 'user', perm: 'users', defaults: { role: 'content_editor', active: true },
    help: 'Super Administrator: everything. Administrator: website, CMS, settings and logs. Content Editor: pages, content and media. Project Manager: projects and media. Enquiry Manager: enquiries and applications.',
    fields: [
      text('name', 'Full name'), text('email', 'Email'),
      { key: 'role', label: 'Role', type: 'select', options: [{ value: 'super_admin', label: 'Super Administrator' }, { value: 'admin', label: 'Administrator' }, { value: 'content_editor', label: 'Content Editor' }, { value: 'project_manager', label: 'Project Manager' }, { value: 'enquiry_manager', label: 'Enquiry Manager' }] },
      { key: 'password', label: 'Password', type: 'password', help: 'At least 10 characters with letters and numbers.' },
      { key: 'active', label: 'Account active', type: 'bool' },
    ],
    columns: [
      { label: 'Name', render: (i) => <strong>{i.name}</strong> }, { label: 'Email', render: (i) => i.email },
      { label: 'Role', render: (i) => <Badge>{String(i.role).replace('_', ' ')}</Badge> }, { label: 'Status', render: (i) => (i.active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Disabled</Badge>) },
      { label: 'Last sign-in', render: (i) => fmtDate(i.lastLoginAt) },
    ],
  },
};
