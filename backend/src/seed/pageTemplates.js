// Starter layouts offered under Admin → Pages → "New from template". Placeholder wording only:
// no client names, certifications or figures are invented. Every block is edited in the visual editor.
const b = (id, type, props) => ({ id, type, props, style: {} });
const header = (eyebrow, title, intro) => b('hdr', 'pageHeader', { eyebrow, title, intro });
const cta = (heading) => b('cta', 'cta', { heading, text: 'Tell us about your requirement and our team will respond with the next steps.', showForm: false, buttonLabel: 'Contact us', buttonUrl: '/contact' });

export const PAGE_TEMPLATES = {
  'service-page': {
    label: 'Service page', description: 'Header, overview with image, key points, process, FAQs and a call to action.',
    blocks: () => [
      header('Service', 'Service name', 'One sentence describing the service.'),
      b('ov', 'textImage', { eyebrow: 'Overview', heading: 'What we deliver', body: ['Describe the service and who it is for.'], image: '', imageSide: 'right' }),
      b('kp', 'featureList', { heading: 'Scope of work', intro: '', items: [{ title: 'Point one', text: 'Describe it.' }, { title: 'Point two', text: 'Describe it.' }, { title: 'Point three', text: 'Describe it.' }] }),
      b('tl', 'timeline', { eyebrow: 'How we work', heading: 'Our approach', intro: '', items: [{ title: 'Plan', text: 'Describe the step.' }, { title: 'Build', text: 'Describe the step.' }, { title: 'Handover', text: 'Describe the step.' }] }),
      b('fq', 'faq', { heading: 'Frequently asked questions', group: '' }),
      cta('Discuss this service with us'),
    ],
  },
  'project-showcase': {
    label: 'Project showcase', description: 'Case-study layout: summary, before/after, milestones and downloads.',
    blocks: () => [
      header('Project', 'Project name', 'Location and type of project.'),
      b('pf', 'projectFacts', { heading: 'Project at a glance', items: [{ label: 'Client', value: '' }, { label: 'Location', value: '' }, { label: 'Built-up area', value: '' }, { label: 'Duration', value: '' }] }),
      b('sm', 'richText', { heading: 'Challenge and solution', body: ['Describe the challenge.', 'Describe how it was solved.'] }),
      b('ba', 'beforeAfter', { eyebrow: 'Transformation', heading: 'Before and after', before: '', after: '', beforeLabel: 'Before', afterLabel: 'After' }),
      b('tl', 'timeline', { eyebrow: 'Milestones', heading: 'Project timeline', intro: '', items: [{ title: 'Start', text: 'Describe the milestone.' }, { title: 'Completion', text: 'Describe the milestone.' }] }),
      b('gl', 'gallery', { eyebrow: '', heading: 'Gallery', intro: '', items: [] }),
      b('dl', 'downloads', { heading: 'Project documents', intro: '', items: [] }),
      cta('Planning a similar project?'),
    ],
  },
  landing: {
    label: 'Landing page', description: 'Compact hero, key points, downloads and an enquiry form.',
    blocks: () => [
      b('h', 'hero', { size: 'compact', eyebrow: 'Campaign', headline: 'Headline goes here', subheadline: 'Supporting line.' }),
      b('kp', 'featureList', { heading: 'Why Phoenix Enterprise', intro: '', items: [{ title: 'Point one', text: 'Describe it.' }, { title: 'Point two', text: 'Describe it.' }] }),
      b('dl', 'downloads', { heading: 'Downloads', intro: '', items: [] }),
      b('cf', 'contactForm', { heading: 'Get in touch', text: 'Tell us about your requirement.' }),
    ],
  },
  'capability-statement': {
    label: 'Capability statement', description: 'Capabilities, safety record placeholders and company documents.',
    blocks: () => [
      header('Company', 'Capability statement', 'What we can build, and how we keep sites safe.'),
      b('cp', 'capabilities', { eyebrow: 'Capabilities', heading: 'Equipment and capability', intro: '', items: [{ title: 'Capability one', text: 'Describe it.', image: '' }, { title: 'Capability two', text: 'Describe it.', image: '' }] }),
      b('ce', 'certifications', { eyebrow: 'Compliance', heading: 'Certifications & registrations', intro: '', items: [] }),
      b('sf', 'safetyRecord', { eyebrow: 'Safety', heading: 'Health, safety and environment', statement: 'Describe the safety approach.', items: [] }),
      b('dl', 'downloads', { heading: 'Company documents', intro: '', items: [] }),
      cta('Request our full profile'),
    ],
  },
  'tender-hub': {
    label: 'Tenders & notices hub', description: 'Header with notices and tenders lists and a documents section.',
    blocks: () => [
      header('Procurement', 'Tenders and notices', 'Current tender invitations and official notices.'),
      b('tc', 'tenderCalendar', { eyebrow: '', heading: 'Closing dates', intro: '' }),
      b('tn', 'listing', { source: 'tenders', limit: 10, eyebrow: '', heading: 'Tenders', intro: '' }),
      b('nt', 'listing', { source: 'notices', limit: 10, eyebrow: '', heading: 'Notices', intro: '' }),
      b('dl', 'downloads', { heading: 'Vendor documents', intro: '', items: [] }),
    ],
  },
};
