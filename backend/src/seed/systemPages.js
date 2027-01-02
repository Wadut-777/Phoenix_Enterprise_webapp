// Built-in listing pages. Each is an ordinary CMS page (editable in the visual editor), made of a
// page header plus a "listing" block that pulls live content, so every public page can be edited.
// They are created on first request (see routes/public.js) and by the seed script.
const header = (eyebrow, title, intro) => ({ id: 'hdr', type: 'pageHeader', props: { eyebrow, title, intro } });
const listing = (source, extra = {}) => ({ id: 'list', type: 'listing', props: { source, ...extra } });

export const SYSTEM_PAGES = {
  services: { title: 'Services', blocks: [header('What we do', 'Our services', 'Multidisciplinary construction, engineering and interior solutions delivered by one coordinated team.'), listing('services')] },
  projects: { title: 'Projects', blocks: [header('Portfolio', 'Our projects', 'Completed and ongoing work across construction, interiors, engineering and infrastructure.'), listing('projects')] },
  industries: { title: 'Industries', blocks: [header('Sectors', 'Industries we serve', 'Our multidisciplinary capabilities support clients across a range of sectors.'), listing('industries')] },
  careers: { title: 'Careers', blocks: [header('Careers', 'Build your career with us', 'Join a multidisciplinary team delivering construction, interiors and engineering projects.'), listing('jobs')] },
  contact: { title: 'Contact Us', blocks: [header('Contact', "Let's discuss your project", 'Tell us what you are planning and our team will respond with the next steps.'), listing('contact')] },
  faqs: { title: 'FAQs', blocks: [header('Help', 'Frequently asked questions', ''), listing('faqs')] },
  news: { title: 'News & Updates', blocks: [header('Latest', 'News & Updates', ''), listing('news')] },
  insights: { title: 'Insights', blocks: [header('Blog', 'Insights', ''), listing('insights')] },
  notices: { title: 'Notices', blocks: [header('Announcements', 'Notices', 'Official notices and announcements from Phoenix Enterprise.'), listing('notices')] },
  'vendor-registration': { title: 'Vendor Registration', blocks: [header('Procurement', 'Vendor registration', 'Register your company to be considered for future supply and subcontract opportunities.'), { id: 'vr', type: 'vendorRegistration', props: { eyebrow: '', heading: '', intro: '' } }] },
  tenders: { title: 'Tenders', blocks: [header('Procurement', 'Tenders', 'Current and past tender invitations. Download tender documents and check closing dates here.'), listing('tenders')] },
};
