/** Field schema used by the admin forms and the editor's Content panel. */
export type Field = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'bool' | 'select' | 'date' | 'datetime' | 'color' | 'image' | 'video'
    | 'file' | 'paras' | 'lines' | 'tags' | 'list' | 'group' | 'ref' | 'multiref' | 'password';
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  fields?: Field[];
  itemLabel?: string;
  source?: string;      // admin collection for ref/multiref
  valueKey?: string;    // '_id' | 'slug'
  labelKey?: string;
  readOnlyOnEdit?: boolean;
};

const link = (key: string, label: string): Field => ({ key, label, type: 'group', fields: [
  { key: 'label', label: 'Label', type: 'text' },
  { key: 'url', label: 'Link (e.g. /contact or https://…)', type: 'text' },
] });

const head: Field[] = [
  { key: 'eyebrow', label: 'Small label above heading', type: 'text' },
  { key: 'heading', label: 'Heading', type: 'text' },
  { key: 'intro', label: 'Introduction', type: 'textarea' },
];

export type BlockDef = { label: string; description: string; fields: Field[]; defaults: () => Record<string, any> };

export const blockDefs: Record<string, BlockDef> = {
  hero: {
    label: 'Hero banner', description: 'Large banner with headline, image or video and buttons.',
    fields: [
      { key: 'size', label: 'Height', type: 'select', options: [{ value: 'full', label: 'Full screen' }, { value: 'compact', label: 'Compact' }] },
      { key: 'eyebrow', label: 'Small label', type: 'text' },
      { key: 'headline', label: 'Headline', type: 'text' },
      { key: 'subheadline', label: 'Supporting text', type: 'textarea' },
      { key: 'image', label: 'Background image', type: 'image' },
      { key: 'video', label: 'Background video (optional)', type: 'video' },
      link('primaryCta', 'Primary button'),
      link('secondaryCta', 'Secondary button'),
    ],
    defaults: () => ({ size: 'compact', eyebrow: '', headline: 'Your headline here', subheadline: '', primaryCta: { label: '', url: '' }, secondaryCta: { label: '', url: '' } }),
  },
  intro: {
    label: 'Company introduction', description: 'Text on the left with highlight points beside it.',
    fields: [
      { key: 'eyebrow', label: 'Small label', type: 'text' }, { key: 'heading', label: 'Heading', type: 'text' },
      { key: 'body', label: 'Paragraphs (blank line between)', type: 'paras' },
      { key: 'image', label: 'Image (optional)', type: 'image' },
      { key: 'highlights', label: 'Highlights', type: 'list', itemLabel: 'Highlight', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }] },
      link('link', 'Link'),
    ],
    defaults: () => ({ eyebrow: 'About', heading: 'Introduce your company', body: ['Write a short overview here.'], highlights: [], link: { label: '', url: '' } }),
  },
  richText: {
    label: 'Text section', description: 'Heading and paragraphs.',
    fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'body', label: 'Paragraphs (blank line between)', type: 'paras', help: 'Start a paragraph with "## " for a sub-heading or "- " for a bullet.' }],
    defaults: () => ({ heading: 'Section heading', body: ['Write your text here.'] }),
  },
  textImage: {
    label: 'Text + image', description: 'Text beside a photograph.',
    fields: [
      { key: 'eyebrow', label: 'Small label', type: 'text' }, { key: 'heading', label: 'Heading', type: 'text' },
      { key: 'body', label: 'Paragraphs', type: 'paras' }, { key: 'image', label: 'Image', type: 'image' },
      { key: 'imageSide', label: 'Image position', type: 'select', options: [{ value: 'right', label: 'Right' }, { value: 'left', label: 'Left' }] },
    ],
    defaults: () => ({ eyebrow: '', heading: 'Heading', body: ['Write your text here.'], image: '', imageSide: 'right' }),
  },
  twoColumn: {
    label: 'Two columns', description: 'Two side-by-side text columns.',
    fields: [
      ...head,
      { key: 'left', label: 'Left column', type: 'group', fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'body', label: 'Paragraphs', type: 'paras' }] },
      { key: 'right', label: 'Right column', type: 'group', fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'body', label: 'Paragraphs', type: 'paras' }] },
    ],
    defaults: () => ({ eyebrow: '', heading: '', intro: '', left: { heading: 'Left', body: ['Text'] }, right: { heading: 'Right', body: ['Text'] } }),
  },
  fullImage: {
    label: 'Full-width image', description: 'An edge-to-edge photograph with optional caption.',
    fields: [
      { key: 'image', label: 'Image', type: 'image' }, { key: 'alt', label: 'Alt text (for accessibility)', type: 'text' },
      { key: 'caption', label: 'Caption', type: 'text' },
      { key: 'height', label: 'Height', type: 'select', options: [{ value: 'sm', label: 'Short' }, { value: 'md', label: 'Medium' }, { value: 'screen', label: 'Full screen' }] },
    ],
    defaults: () => ({ image: '', alt: '', caption: '', height: 'md' }),
  },
  serviceGrid: {
    label: 'Service grid', description: 'Cards for your services (content from Services).',
    fields: [...head, { key: 'limit', label: 'How many to show', type: 'number' }],
    defaults: () => ({ eyebrow: 'What we do', heading: 'Our services', intro: '', limit: 10 }),
  },
  projectGallery: {
    label: 'Project gallery', description: 'Project cards with category filter (content from Projects).',
    fields: [...head, { key: 'featuredOnly', label: 'Only featured projects', type: 'bool' }, { key: 'limit', label: 'How many to show', type: 'number' }],
    defaults: () => ({ eyebrow: 'Portfolio', heading: 'Featured projects', intro: '', featuredOnly: true, limit: 6 }),
  },
  featureList: {
    label: 'Feature list', description: 'Numbered points on a dark background.',
    fields: [...head, { key: 'items', label: 'Items', type: 'list', itemLabel: 'Item', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }] }],
    defaults: () => ({ eyebrow: '', heading: 'Why choose us', intro: '', items: [{ title: 'Point one', text: 'Describe it.' }] }),
  },
  industries: {
    label: 'Industries', description: 'Industry tiles (content from Industries).',
    fields: head, defaults: () => ({ eyebrow: 'Sectors', heading: 'Industries we serve', intro: '' }),
  },
  process: {
    label: 'Process steps', description: 'Numbered work-process steps.',
    fields: [...head, { key: 'steps', label: 'Steps', type: 'list', itemLabel: 'Step', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }] }],
    defaults: () => ({ eyebrow: 'How we work', heading: 'Our process', intro: '', steps: [{ title: 'Step one', text: 'Describe it.' }] }),
  },
  stats: {
    label: 'Statistics', description: 'Key figures. Only enter figures that are accurate.',
    fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'items', label: 'Figures', type: 'list', itemLabel: 'Figure', fields: [{ key: 'value', label: 'Value', type: 'text' }, { key: 'suffix', label: 'Suffix (e.g. +)', type: 'text' }, { key: 'label', label: 'Label', type: 'text' }] }],
    defaults: () => ({ heading: 'At a glance', items: [] }),
  },
  clients: { label: 'Client logos', description: 'Logos from Clients.', fields: [{ key: 'heading', label: 'Heading', type: 'text' }], defaults: () => ({ heading: 'Clients & partners' }) },
  testimonials: { label: 'Testimonials', description: 'Quotes from Testimonials.', fields: [{ key: 'heading', label: 'Heading', type: 'text' }], defaults: () => ({ heading: 'What clients say' }) },
  people: {
    label: 'Leadership / people', description: 'Photos with names and roles.',
    fields: [{ key: 'eyebrow', label: 'Small label', type: 'text' }, { key: 'heading', label: 'Heading', type: 'text' },
      { key: 'items', label: 'People', type: 'list', itemLabel: 'Person', fields: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'role', label: 'Role', type: 'text' }, { key: 'bio', label: 'Short bio', type: 'textarea' }, { key: 'photo', label: 'Photo', type: 'image' }] }],
    defaults: () => ({ eyebrow: '', heading: 'Leadership', items: [] }),
  },
  faq: { label: 'FAQ accordion', description: 'Questions from FAQs.', fields: [...head, { key: 'group', label: 'Only this FAQ group (optional)', type: 'text' }], defaults: () => ({ eyebrow: '', heading: 'Frequently asked questions', intro: '', group: '' }) },
  video: { label: 'Video', description: 'An uploaded video player.', fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'url', label: 'Video', type: 'video' }, { key: 'poster', label: 'Poster image', type: 'image' }], defaults: () => ({ heading: '', url: '', poster: '' }) },
  cta: {
    label: 'Call-to-action banner', description: 'Heading with a button or an enquiry form.',
    fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'showForm', label: 'Show enquiry form', type: 'bool' }, { key: 'buttonLabel', label: 'Button label', type: 'text' }, { key: 'buttonUrl', label: 'Button link', type: 'text' }],
    defaults: () => ({ heading: "Let's Build Something Exceptional Together.", text: '', showForm: false, buttonLabel: 'Discuss Your Project', buttonUrl: '/contact' }),
  },
  contactForm: { label: 'Contact form', description: 'The enquiry form.', fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }], defaults: () => ({ heading: 'Contact us', text: '' }) },
  html: { label: 'Custom HTML', description: 'Raw HTML (administrators only).', fields: [{ key: 'code', label: 'HTML', type: 'textarea', help: 'Only administrators can add or change this block.' }], defaults: () => ({ code: '' }) },
  pageHeader: {
    label: 'Page header', description: 'Title banner with a small label and intro line.',
    fields: [
      { key: 'eyebrow', label: 'Small label', type: 'text' }, { key: 'title', label: 'Title', type: 'text' },
      { key: 'intro', label: 'Intro', type: 'textarea' }, { key: 'image', label: 'Background image (optional)', type: 'image' },
    ],
    defaults: () => ({ eyebrow: '', title: 'Page title', intro: '', image: '' }),
  },
  listing: {
    label: 'Live list', description: 'Services, projects, industries, jobs, news, notices, tenders, FAQs or contact details.',
    fields: [
      { key: 'source', label: 'What to show', type: 'select', options: [
        { value: 'services', label: 'Services' }, { value: 'projects', label: 'Projects (with filters)' }, { value: 'industries', label: 'Industries' },
        { value: 'jobs', label: 'Job openings' }, { value: 'news', label: 'News & updates' }, { value: 'insights', label: 'Insights (blog)' },
        { value: 'notices', label: 'Notices' }, { value: 'tenders', label: 'Tenders' }, { value: 'faqs', label: 'FAQs' }, { value: 'contact', label: 'Contact form & details' },
      ] },
      { key: 'limit', label: 'Max items (notices and tenders)', type: 'number' },
      ...head,
    ],
    defaults: () => ({ source: 'notices', limit: 10, eyebrow: '', heading: '', intro: '' }),
  },
  section: {
    label: 'Section (columns)', description: 'A container with 1 to 3 columns. Add other blocks inside each column.',
    fields: [
      { key: 'columns', label: 'Columns', type: 'select', options: [{ value: '1', label: 'One' }, { value: '2', label: 'Two' }, { value: '3', label: 'Three' }] },
      { key: 'width', label: 'Width', type: 'select', options: [{ value: '', label: 'Standard' }, { value: 'narrow', label: 'Narrow' }, { value: 'full', label: 'Full width' }] },
      { key: 'anchor', label: 'Anchor id (for #links)', type: 'text', help: 'Letters, numbers and dashes. A menu link to /page#id scrolls here.' },
      ...head,
    ],
    defaults: () => ({ columns: '2', width: '', anchor: '', eyebrow: '', heading: '', intro: '' }),
  },
  savedSection: {
    label: 'Reusable section', description: 'A section saved once and shared by many pages. Editing it updates them all.',
    fields: [{ key: 'slug', label: 'Reusable section', type: 'ref', source: 'sections', valueKey: 'slug', labelKey: 'title' }],
    defaults: () => ({ slug: '' }),
  },
  capabilities: {
    label: 'Capabilities / equipment', description: 'Cards for capabilities, plant or equipment, each with an optional photo.',
    fields: [...head, { key: 'items', label: 'Items', type: 'list', itemLabel: 'Capability', fields: [
      { key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'image', label: 'Photo', type: 'image' },
    ] }],
    defaults: () => ({ eyebrow: 'Capabilities', heading: 'What we can deliver', intro: '', items: [{ title: 'Capability', text: 'Describe it.', image: '' }] }),
  },
  safetyRecord: {
    label: 'Safety record', description: 'Safety statement with figures. Only add figures you can substantiate.',
    fields: [
      { key: 'eyebrow', label: 'Small label', type: 'text' }, { key: 'heading', label: 'Heading', type: 'text' },
      { key: 'statement', label: 'Statement', type: 'textarea' },
      { key: 'items', label: 'Figures', type: 'list', itemLabel: 'Figure', fields: [
        { key: 'value', label: 'Value', type: 'text' }, { key: 'label', label: 'Label', type: 'text' }, { key: 'note', label: 'Note (period, source)', type: 'text' },
      ] },
    ],
    defaults: () => ({ eyebrow: 'Safety', heading: 'Health, safety and environment', statement: 'Describe the safety approach here.', items: [] }),
  },
  timeline: {
    label: 'Timeline', description: 'Numbered milestones or steps down the page.',
    fields: [...head, { key: 'items', label: 'Steps', type: 'list', itemLabel: 'Step', fields: [
      { key: 'date', label: 'Date or phase (optional)', type: 'text' }, { key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' },
    ] }],
    defaults: () => ({ eyebrow: '', heading: 'Project timeline', intro: '', items: [{ date: '', title: 'Step one', text: 'Describe it.' }] }),
  },
  beforeAfter: {
    label: 'Before / after slider', description: 'Two photographs compared with a draggable divider.',
    fields: [...head, { key: 'before', label: 'Before image', type: 'image' }, { key: 'after', label: 'After image', type: 'image' },
      { key: 'beforeLabel', label: 'Before label', type: 'text' }, { key: 'afterLabel', label: 'After label', type: 'text' }],
    defaults: () => ({ eyebrow: '', heading: 'Before and after', intro: '', before: '', after: '', beforeLabel: 'Before', afterLabel: 'After' }),
  },
  downloads: {
    label: 'Downloads', description: 'A list of documents (brochures, registrations, forms). Upload files in the Media library first.',
    fields: [...head, { key: 'items', label: 'Documents', type: 'list', itemLabel: 'Document', fields: [
      { key: 'label', label: 'Title', type: 'text' }, { key: 'description', label: 'Description', type: 'text' }, { key: 'url', label: 'File', type: 'file' },
    ] }],
    defaults: () => ({ eyebrow: '', heading: 'Downloads', intro: '', items: [] }),
  },
  certifications: {
    label: 'Certifications & compliance', description: 'Registrations, certificates and licences with downloadable copies. Add only what you hold.',
    fields: [...head, { key: 'items', label: 'Certificates', type: 'list', itemLabel: 'Certificate', fields: [
      { key: 'title', label: 'Title', type: 'text' }, { key: 'issuer', label: 'Issued by', type: 'text' },
      { key: 'number', label: 'Number (optional)', type: 'text' }, { key: 'validUntil', label: 'Valid until (optional)', type: 'text' },
      { key: 'image', label: 'Logo or badge (optional)', type: 'image' }, { key: 'file', label: 'Certificate file (optional)', type: 'file' },
    ] }],
    defaults: () => ({ eyebrow: 'Compliance', heading: 'Certifications & registrations', intro: '', items: [] }),
  },
  gallery: {
    label: 'Photo gallery (lightbox)', description: 'A filterable photo grid that opens each photo full screen.',
    fields: [...head, { key: 'items', label: 'Photos', type: 'list', itemLabel: 'Photo', fields: [
      { key: 'image', label: 'Image', type: 'image' }, { key: 'caption', label: 'Caption', type: 'text' }, { key: 'category', label: 'Category (for filter buttons)', type: 'text' },
    ] }],
    defaults: () => ({ eyebrow: '', heading: 'Gallery', intro: '', items: [] }),
  },
  projectFacts: {
    label: 'Project facts panel', description: 'Key facts such as client, location, area, duration. Empty values are hidden.',
    fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'items', label: 'Facts', type: 'list', itemLabel: 'Fact', fields: [
      { key: 'label', label: 'Label', type: 'text' }, { key: 'value', label: 'Value', type: 'text' },
    ] }],
    defaults: () => ({ heading: 'Project at a glance', items: [{ label: 'Client', value: '' }, { label: 'Location', value: '' }, { label: 'Built-up area', value: '' }, { label: 'Duration', value: '' }, { label: 'Delivery method', value: '' }] }),
  },
  quoteWizard: {
    label: 'Quote request wizard', description: 'A four-step enquiry (service, scale, location and timing, contact). Goes to Enquiries.',
    fields: [...head, { key: 'scaleOptions', label: 'Project size options', type: 'lines', help: 'One per line, e.g. Small, Medium, Large.' },
      { key: 'timelineOptions', label: 'Timeline options', type: 'lines' }],
    defaults: () => ({ eyebrow: 'Get a quote', heading: 'Tell us about your project', intro: 'Four quick steps. We will respond with the next steps.', scaleOptions: ['Small', 'Medium', 'Large', 'Not sure yet'], timelineOptions: ['As soon as possible', 'Within 3 months', '3 to 6 months', 'Just planning'] }),
  },
  projectMap: {
    label: 'Project map', description: 'Pick a project to see its location on a map. Add latitude and longitude to projects.',
    fields: [...head, { key: 'zoom', label: 'Map zoom (1 to 18)', type: 'number' }],
    defaults: () => ({ eyebrow: 'Where we build', heading: 'Project locations', intro: '', zoom: 13 }),
  },
  tenderCalendar: {
    label: 'Tender calendar', description: 'A month view of tender closing dates, linking to each tender.',
    fields: head,
    defaults: () => ({ eyebrow: 'Procurement', heading: 'Tender calendar', intro: '' }),
  },
  vendorRegistration: {
    label: 'Vendor registration form', description: 'Suppliers and contractors register and upload documents. Goes to Admin → Vendors.',
    fields: head,
    defaults: () => ({ eyebrow: 'Procurement', heading: 'Vendor registration', intro: 'Register your company to be considered for future supply and subcontract opportunities.' }),
  },
  subscribe: {
    label: 'Email alerts sign-up', description: 'Visitors subscribe to notice and tender alerts (they confirm by email).',
    fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'notices', label: 'Offer notice alerts', type: 'bool' }, { key: 'tenders', label: 'Offer tender alerts', type: 'bool' }],
    defaults: () => ({ heading: 'Get alerts by email', notices: true, tenders: true }),
  },
  noticeTicker: {
    label: 'Notice strip', description: 'A slim bar of the latest or pinned notices.',
    fields: [
      { key: 'heading', label: 'Label', type: 'text' }, { key: 'limit', label: 'How many', type: 'number' },
      { key: 'pinnedOnly', label: 'Only pinned notices', type: 'bool' },
    ],
    defaults: () => ({ heading: 'Notices', limit: 4, pinnedOnly: false }),
  },
};

/** Ready-made multi-block sections, so a whole section can be added to any page in one click. Placeholder copy only. */
export const sectionTemplates: { label: string; description: string; blocks: { type: string; props: Record<string, any> }[] }[] = [
  { label: 'Notices & open tenders', description: 'Latest notices followed by tenders that are open now.', blocks: [
    { type: 'listing', props: { source: 'notices', limit: 5, eyebrow: 'Announcements', heading: 'Latest notices', intro: '' } },
    { type: 'listing', props: { source: 'tenders', limit: 5, eyebrow: 'Procurement', heading: 'Tenders', intro: '' } },
  ] },
  { label: 'Text with image', description: 'Heading and paragraph beside a photo.', blocks: [
    { type: 'textImage', props: { eyebrow: 'Section label', heading: 'Section heading', body: ['Write the section text here.'], image: '', imageSide: 'right' } },
  ] },
  { label: 'Three key points', description: 'A heading with three numbered points.', blocks: [
    { type: 'featureList', props: { eyebrow: '', heading: 'Key points', intro: '', items: [
      { title: 'Point one', text: 'Describe it.' }, { title: 'Point two', text: 'Describe it.' }, { title: 'Point three', text: 'Describe it.' },
    ] } },
  ] },
  { label: 'Questions & answers', description: 'FAQ section followed by a call to action.', blocks: [
    { type: 'faq', props: { eyebrow: 'Help', heading: 'Frequently asked questions', intro: '', group: '' } },
    { type: 'cta', props: { heading: 'Still have a question?', text: 'Get in touch and our team will help.', showForm: false } },
  ] },
  { label: 'Enquiry section', description: 'Heading with the enquiry form.', blocks: [
    { type: 'contactForm', props: { heading: 'Get in touch', text: 'Tell us about your requirement.' } },
  ] },
];

export const styleFields: Field[] = [
  { key: 'background', label: 'Background colour', type: 'color' },
  { key: 'color', label: 'Text colour', type: 'color' },
  { key: 'paddingTop', label: 'Space above (px)', type: 'number' },
  { key: 'paddingBottom', label: 'Space below (px)', type: 'number' },
  { key: 'showFrom', label: 'Show from (optional)', type: 'datetime' },
  { key: 'showUntil', label: 'Hide after (optional)', type: 'datetime' },
  { key: 'hideOn', label: 'Hide on devices', type: 'select', options: [{ value: '', label: 'Show everywhere' }, { value: 'mobile', label: 'Hide on mobile' }, { value: 'desktop', label: 'Hide on desktop' }] },
  { key: 'align', label: 'Text alignment', type: 'select', options: [{ value: '', label: 'Default' }, { value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }] },
];

export const seoFields: Field[] = [
  { key: 'metaTitle', label: 'Meta title', type: 'text', help: 'Aim for under 60 characters.' },
  { key: 'metaDescription', label: 'Meta description', type: 'textarea', help: 'Aim for 120 to 160 characters.' },
  { key: 'ogImage', label: 'Social sharing image', type: 'image' },
  { key: 'canonicalUrl', label: 'Canonical URL (optional)', type: 'text' },
  { key: 'noIndex', label: 'Hide from search engines', type: 'bool' },
];

export function emptyFrom(fields: Field[]): Record<string, any> {
  const o: Record<string, any> = {};
  for (const f of fields) {
    o[f.key] = f.type === 'bool' ? false : ['list', 'lines', 'paras', 'tags', 'multiref'].includes(f.type) ? [] : f.type === 'group' ? emptyFrom(f.fields || []) : f.type === 'number' ? null : '';
  }
  return o;
}
