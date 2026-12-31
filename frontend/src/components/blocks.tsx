import { Fragment, createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  useCategories, useClients, useFaqs, useIndustries, usePage, useProjects, useServices, useTestimonials,
  type Block,
} from '../lib/api';
import { Arrow, Empty, ErrorState, Img, Loading, RichText, SmartLink } from './ui';
import { ProjectCard, ServiceCard } from './cards';
import { EnquiryForm } from './EnquiryForm';
import { ChildFrame, EditCtx, EditFrame, EditNote, InsertBar, Txt, useEdit, useEditing } from './edit';

type P = Record<string, any>;

/** Per-block style overrides, edited from the visual editor's Style tab. */
function Wrap({ id, style, children, className = '' }: { id?: string; style?: P; children: ReactNode; className?: string }) {
  const s: P = style || {};
  return (
    <section
      id={id}
      className={className}
      style={{
        backgroundColor: s.background || undefined,
        color: s.color || undefined,
        paddingTop: s.paddingTop ?? undefined,
        paddingBottom: s.paddingBottom ?? undefined,
        textAlign: s.align || undefined,
      }}
    >
      {children}
    </section>
  );
}

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6, ease: 'easeOut' as const },
};

/** Eyebrow / heading / intro trio used by most blocks. */
function Head({ p, light = false }: { p: P; light?: boolean }) {
  const editing = useEditing();
  if (!editing && !p.eyebrow && !p.heading && !p.intro) return null;
  return (
    <div className="mb-12 max-w-3xl">
      <Txt p={p} k="eyebrow" as="p" className="eyebrow" />
      <Txt p={p} k="heading" as="h2" className={`h-section block ${light ? 'text-paper' : ''}`} />
      <Txt p={p} k="intro" as="p" multiline className={`mt-5 block text-lg leading-relaxed ${light ? 'text-paper/70' : 'text-graphite/80'}`} />
    </div>
  );
}

/** Paragraphs: formatted on the public site, raw editable lines inside the editor. */
function Paras({ p, k, className = '' }: { p: P; k: string; className?: string }) {
  const editing = useEditing();
  const lines: string[] = p[k] || [];
  if (!editing) return <RichText lines={lines} className={className} />;
  return (
    <div className={`space-y-5 text-lg leading-relaxed text-graphite/90 ${className}`}>
      {lines.map((_, i) => <Txt key={i} p={p} k={`${k}.${i}`} as="p" multiline className="block" />)}
      {!lines.length && <p className="text-sm text-concrete">Add paragraphs in the Content panel.</p>}
    </div>
  );
}

function Placeholder({ children }: { children: ReactNode }) {
  return <div className="container-site py-10"><Empty>{children}</Empty></div>;
}

/* ---------------- hero ---------------- */
function Hero({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const compact = p.size === 'compact';
  return (
    <section className={`relative isolate flex items-end overflow-hidden bg-ink text-paper ${compact ? '' : 'min-h-[88vh]'}`} style={{ backgroundColor: style?.background || undefined, textAlign: style?.align || undefined }}>
      {p.video ? (
        <video className="absolute inset-0 h-full w-full object-cover opacity-50" src={p.video} autoPlay muted loop playsInline poster={p.image || undefined} />
      ) : (
        <Img src={p.image} priority className={`!absolute inset-0 ${p.image ? 'opacity-55' : 'opacity-100'}`} />
      )}
      <div className="absolute inset-0 bg-ink/40" aria-hidden="true" />
      <div className={`container-site relative ${compact ? 'py-20 sm:py-28' : 'pb-20 pt-40 sm:pb-28'}`} style={{ paddingTop: style?.paddingTop ?? undefined, paddingBottom: style?.paddingBottom ?? undefined }}>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: 'easeOut' }}>
          <Txt p={p} k="eyebrow" as="p" className="eyebrow" />
          <Txt p={p} k="headline" as="h1" className={`block max-w-5xl font-display font-extrabold leading-[1.02] ${compact ? 'text-4xl sm:text-6xl' : 'text-5xl sm:text-7xl lg:text-8xl'}`} />
          <Txt p={p} k="subheadline" as="p" multiline className="mt-7 block max-w-2xl text-lg text-paper/80 sm:text-xl" />
          <div className="mt-10 flex flex-wrap gap-4">
            {p.primaryCta?.label && <SmartLink to={p.primaryCta.url || '/'} className="btn-primary"><Txt p={p} k="primaryCta.label" />{!editing && <Arrow />}</SmartLink>}
            {p.secondaryCta?.label && <SmartLink to={p.secondaryCta.url || '/'} className="btn-outline text-paper"><Txt p={p} k="secondaryCta.label" /></SmartLink>}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- intro / text blocks ---------------- */
function Intro({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section">
      <div className="container-site grid gap-14 lg:grid-cols-12">
        <motion.div {...fade} className="lg:col-span-6">
          <Txt p={p} k="eyebrow" as="p" className="eyebrow" />
          <Txt p={p} k="heading" as="h2" className="h-section block" />
          <Paras p={p} k="body" className="mt-8" />
          {p.link?.label && (
            <SmartLink to={p.link.url || '/'} className="mt-8 inline-flex items-center gap-2 font-semibold text-ember hover:gap-3">
              <Txt p={p} k="link.label" /> <Arrow />
            </SmartLink>
          )}
        </motion.div>
        <div className="lg:col-span-6">
          {p.image && <Img src={p.image} alt={p.heading} className="mb-8 aspect-[16/10] w-full" />}
          <dl className="grid gap-px bg-stone">
            {(p.highlights || []).map((h: P, i: number) => (
              <div key={i} className="bg-paper py-6 first:pt-0">
                <dt className="font-display text-lg font-bold"><Txt p={p} k={`highlights.${i}.title`} /></dt>
                <dd className="mt-1 text-graphite/75"><Txt p={p} k={`highlights.${i}.text`} multiline /></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Wrap>
  );
}

function RichTextBlock({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-4xl">
        <Txt p={p} k="heading" as="h2" className="h-section mb-8 block" />
        <Paras p={p} k="body" />
      </div>
    </Wrap>
  );
}

function TextImage({ p, style }: { p: P; style?: P }) {
  const left = p.imageSide === 'left';
  return (
    <Wrap style={style} className="section">
      <div className="container-site grid items-center gap-14 lg:grid-cols-2">
        <div className={left ? 'lg:order-2' : ''}>
          <Txt p={p} k="eyebrow" as="p" className="eyebrow" />
          <Txt p={p} k="heading" as="h2" className="h-section mb-6 block" />
          <Paras p={p} k="body" />
        </div>
        <Img src={p.image} alt={p.heading} className="aspect-[4/3] w-full" />
      </div>
    </Wrap>
  );
}

function TwoColumn({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        <div className="grid gap-14 md:grid-cols-2">
          {(['left', 'right'] as const).map((side) => (
            <div key={side}>
              <Txt p={p} k={`${side}.heading`} as="h3" className="mb-4 block font-display text-2xl font-bold" />
              <Paras p={p} k={`${side}.body`} />
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function FullImage({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const h = p.height === 'screen' ? 'h-screen' : p.height === 'sm' ? 'h-[40vh]' : 'h-[65vh]';
  return (
    <Wrap style={style}>
      <figure className="relative">
        <Img src={p.image} alt={p.alt || p.caption} className={`w-full ${h}`} />
        {(p.caption || editing) && (
          <figcaption className="absolute bottom-0 left-0 bg-ink/85 px-6 py-3 text-sm text-paper"><Txt p={p} k="caption" /></figcaption>
        )}
      </figure>
    </Wrap>
  );
}

function Html({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  return (
    <Wrap style={style}>
      {p.code
        ? <div dangerouslySetInnerHTML={{ __html: p.code }} />
        : editing ? <Placeholder>Custom HTML block. Add code in the Content panel.</Placeholder> : null}
    </Wrap>
  );
}

/* ---------------- services ---------------- */
function ServiceGrid({ p, style }: { p: P; style?: P }) {
  const { data, isLoading, error, refetch } = useServices();
  const items = (data?.items ?? []).slice(0, p.limit || 12);
  return (
    <Wrap style={style} className="section bg-white">
      <div className="container-site">
        <Head p={p} />
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !items.length ? <Empty>No services published yet.</Empty> : (
          <div className="grid gap-px bg-stone sm:grid-cols-2 lg:grid-cols-3 [&>*]:bg-white">
            {items.map((s, i) => <motion.div key={s.slug} {...fade} transition={{ ...fade.transition, delay: (i % 3) * 0.08 }}><ServiceCard s={s} index={i} /></motion.div>)}
          </div>
        )}
      </div>
      <EditNote label="Manage services" to="/admin/services" />
    </Wrap>
  );
}

/* ---------------- projects ---------------- */
function ProjectGallery({ p, style }: { p: P; style?: P }) {
  const [cat, setCat] = useState('');
  const cats = useCategories();
  const { data, isLoading, error, refetch } = useProjects({ featured: p.featuredOnly ? true : undefined, limit: p.limit || 6 });
  const items = useMemo(() => (data?.items ?? []).filter((i) => !cat || i.category?.slug === cat), [data, cat]);
  const present = new Set((data?.items ?? []).map((i) => i.category?.slug));
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Head p={p} />
          <Link to="/projects" className="mb-12 inline-flex items-center gap-2 font-semibold text-ember">All projects <Arrow /></Link>
        </div>
        {!!cats.data?.items.length && (data?.items.length ?? 0) > 1 && (
          <div className="-mt-6 mb-10 flex flex-wrap gap-2" role="group" aria-label="Filter projects">
            {[{ slug: '', name: 'All' }, ...cats.data.items.filter((c) => present.has(c.slug))].map((c) => (
              <button key={c.slug || 'all'} onClick={() => setCat(c.slug)} aria-pressed={cat === c.slug}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${cat === c.slug ? 'bg-ink text-paper' : 'bg-stone text-ink hover:bg-ink/10'}`}>{c.name}</button>
            ))}
          </div>
        )}
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !items.length ? <Empty>No projects to show yet.</Empty> : (
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((proj, i) => <motion.div key={proj._id} {...fade} transition={{ ...fade.transition, delay: (i % 3) * 0.08 }}><ProjectCard p={proj} /></motion.div>)}
          </div>
        )}
      </div>
      <EditNote label="Manage projects" to="/admin/projects" />
    </Wrap>
  );
}

/* ---------------- feature list ---------------- */
function FeatureList({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section bg-ink text-paper">
      <div className="container-site">
        <Head p={p} light />
        <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {(p.items || []).map((it: P, i: number) => (
            <motion.div key={i} {...fade} className="border-t border-white/15 pt-6">
              <span className="font-display text-sm font-bold text-ember">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 font-display text-xl font-bold"><Txt p={p} k={`items.${i}.title`} /></h3>
              <p className="mt-3 leading-relaxed text-paper/70"><Txt p={p} k={`items.${i}.text`} multiline /></p>
            </motion.div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

/* ---------------- industries ---------------- */
function Industries({ p, style }: { p: P; style?: P }) {
  const { data, isLoading, error, refetch } = useIndustries();
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !data?.items.length ? <Empty>No industries published yet.</Empty> : (
          <ul className="grid border-l border-t border-stone sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((i) => (
              <li key={i.slug} className="border-b border-r border-stone">
                <Link to={`/industries/${i.slug}`} className="group flex h-full flex-col p-8 transition-colors hover:bg-ink hover:text-paper">
                  <h3 className="font-display text-xl font-bold">{i.name}</h3>
                  <p className="mt-3 flex-1 text-sm text-graphite/75 group-hover:text-paper/70">{i.summary}</p>
                  <span className="mt-6 text-ember"><Arrow className="h-5 w-5 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <EditNote label="Manage industries" to="/admin/industries" />
    </Wrap>
  );
}

/* ---------------- process ---------------- */
function Process({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section bg-white">
      <div className="container-site">
        <Head p={p} />
        <ol className="grid gap-px bg-stone sm:grid-cols-2 lg:grid-cols-3 [&>*]:bg-white">
          {(p.steps || []).map((s: P, i: number) => (
            <li key={i} className="p-8">
              <span className="font-display text-5xl font-extrabold text-ember/90">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-4 font-display text-xl font-bold"><Txt p={p} k={`steps.${i}.title`} /></h3>
              <p className="mt-2 text-graphite/75"><Txt p={p} k={`steps.${i}.text`} multiline /></p>
            </li>
          ))}
        </ol>
      </div>
    </Wrap>
  );
}

/* ---------------- stats ---------------- */
function Stats({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items = (p.items || []).filter((i: P) => i.value !== '' && i.value != null);
  if (!items.length) return editing ? <Placeholder>Statistics block. Add figures in the Content panel.</Placeholder> : null;
  return (
    <Wrap style={style} className="bg-ember py-16 text-white">
      <div className="container-site">
        {(p.heading || editing) && <Txt p={p} k="heading" as="p" className="mb-8 block text-xs font-semibold uppercase tracking-[0.2em] text-white/80" />}
        <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {(p.items || []).map((i: P, idx: number) => (i.value === '' || i.value == null) ? null : (
            <div key={idx}>
              <dd className="font-display text-6xl font-extrabold leading-none"><Txt p={p} k={`items.${idx}.value`} />{i.suffix}</dd>
              <dt className="mt-3 text-sm font-medium uppercase tracking-wider text-white/85"><Txt p={p} k={`items.${idx}.label`} /></dt>
            </div>
          ))}
        </dl>
      </div>
    </Wrap>
  );
}

/* ---------------- clients / testimonials ---------------- */
function Clients({ p, style }: { p: P; style?: P }) {
  const { data } = useClients();
  const editing = useEditing();
  if (!data?.items.length) return editing ? <Wrap style={style}><Placeholder>Client logos appear here once added under Clients.</Placeholder><EditNote label="Manage clients" to="/admin/clients" /></Wrap> : null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        <ul className="grid grid-cols-2 items-center gap-10 sm:grid-cols-3 lg:grid-cols-6">
          {data.items.map((c) => (
            <li key={c._id} className="grid h-20 place-items-center grayscale transition hover:grayscale-0">
              {c.logo ? <img src={c.logo} alt={c.name} loading="lazy" className="max-h-full max-w-full object-contain" /> : <span className="font-display font-bold text-concrete">{c.name}</span>}
            </li>
          ))}
        </ul>
      </div>
      <EditNote label="Manage clients" to="/admin/clients" />
    </Wrap>
  );
}

function Testimonials({ p, style }: { p: P; style?: P }) {
  const { data } = useTestimonials();
  const editing = useEditing();
  if (!data?.items.length) return editing ? <Wrap style={style}><Placeholder>Testimonials appear here once added under Testimonials.</Placeholder><EditNote label="Manage testimonials" to="/admin/testimonials" /></Wrap> : null;
  return (
    <Wrap style={style} className="section bg-white">
      <div className="container-site">
        <Head p={p} />
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((t) => (
            <figure key={t._id} className="border-l-2 border-ember bg-paper p-8">
              <blockquote className="text-lg leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-6 text-sm"><strong className="font-display">{t.author}</strong>{(t.role || t.company) && <span className="text-concrete"> · {[t.role, t.company].filter(Boolean).join(', ')}</span>}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <EditNote label="Manage testimonials" to="/admin/testimonials" />
    </Wrap>
  );
}

/* ---------------- people, faq, video, cta ---------------- */
function People({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  if (!p.items?.length) return editing ? <Wrap style={style}><Placeholder>Leadership block. Add people in the Content panel.</Placeholder></Wrap> : null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {p.items.map((m: P, i: number) => (
            <div key={i}>
              <Img src={m.photo} alt={m.name} className="aspect-[4/5] w-full" />
              <h3 className="mt-4 font-display text-lg font-bold"><Txt p={p} k={`items.${i}.name`} /></h3>
              <p className="text-sm text-ember"><Txt p={p} k={`items.${i}.role`} /></p>
              {m.bio && <p className="mt-2 text-sm text-graphite/75"><Txt p={p} k={`items.${i}.bio`} multiline /></p>}
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

export function FaqList({ group }: { group?: string }) {
  const { data, isLoading, error, refetch } = useFaqs();
  const [open, setOpen] = useState<string | null>(null);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState onRetry={refetch} />;
  const items = (data?.items ?? []).filter((f) => !group || f.group === group);
  if (!items.length) return <Empty>No FAQs published yet.</Empty>;
  return (
    <div className="divide-y divide-stone border-y border-stone">
      {items.map((f) => (
        <div key={f._id}>
          <h3>
            <button className="flex w-full items-center justify-between gap-6 py-6 text-left font-display text-lg font-semibold" aria-expanded={open === f._id} aria-controls={`faq-${f._id}`} onClick={() => setOpen(open === f._id ? null : f._id)}>
              {f.question}
              <span className="text-2xl text-ember" aria-hidden="true">{open === f._id ? '−' : '+'}</span>
            </button>
          </h3>
          <div id={`faq-${f._id}`} role="region" hidden={open !== f._id} className="pb-6 pr-10 leading-relaxed text-graphite/80">{f.answer}</div>
        </div>
      ))}
    </div>
  );
}

function Faq({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-4xl">
        <Head p={p} />
        <FaqList group={p.group || undefined} />
      </div>
      <EditNote label="Manage FAQs" to="/admin/faqs" />
    </Wrap>
  );
}

function Video({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  if (!p.url) return editing ? <Wrap style={style}><Placeholder>Video block. Choose a video in the Content panel.</Placeholder></Wrap> : null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        <video src={p.url} controls preload="metadata" poster={p.poster || undefined} className="aspect-video w-full bg-ink" />
      </div>
    </Wrap>
  );
}

function Cta({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section bg-ink text-paper">
      <div className={`container-site grid gap-12 ${p.showForm ? 'lg:grid-cols-2' : ''}`}>
        <div>
          <Txt p={p} k="heading" as="h2" className="h-section block max-w-xl" />
          <Txt p={p} k="text" as="p" multiline className="mt-6 block max-w-lg text-lg text-paper/75" />
          {!p.showForm && <Link to={p.buttonUrl || '/contact'} className="btn-primary mt-8"><Txt p={p} k="buttonLabel" />{!p.buttonLabel && 'Discuss Your Project'} <Arrow /></Link>}
        </div>
        {p.showForm && <EnquiryForm dark source="cta" />}
      </div>
    </Wrap>
  );
}

function ContactFormBlock({ p, style }: { p: P; style?: P }) {
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-3xl">
        <div className="mb-12 max-w-3xl">
          <Txt p={p} k="heading" as="h2" className="h-section block" />
          <Txt p={p} k="text" as="p" multiline className="mt-5 block text-lg text-graphite/80" />
        </div>
        <EnquiryForm source="contact-block" />
      </div>
    </Wrap>
  );
}

/* ---------------- section container (columns holding other blocks) ---------------- */
const KidsCtx = createContext<Map<string, Block[]>>(new Map());

/** Visibility settings from the Style tab: a show window and hiding on mobile or desktop. */
function visibility(style?: P) {
  const now = Date.now();
  const from = style?.showFrom ? new Date(style.showFrom).getTime() : 0;
  const until = style?.showUntil ? new Date(style.showUntil).getTime() : 0;
  const hidden = (!!from && from > now) || (!!until && until < now);
  const cls = style?.hideOn === 'mobile' ? 'max-md:hidden' : style?.hideOn === 'desktop' ? 'md:hidden' : '';
  const note = [
    style?.showFrom && `from ${new Date(style.showFrom).toLocaleDateString()}`,
    style?.showUntil && `until ${new Date(style.showUntil).toLocaleDateString()}`,
    style?.hideOn && `hidden on ${style.hideOn}`,
  ].filter(Boolean).join(' · ');
  return { hidden, cls, note };
}

function VisibilityChip({ style }: { style?: P }) {
  const { note } = visibility(style);
  if (!note) return null;
  return <p className="bg-amber-100 px-3 py-1 text-center text-[11px] font-semibold uppercase tracking-wider text-amber-900">Visibility: {note}</p>;
}

function Shown({ b }: { b: Block }) {
  const C = registry[b.type];
  const v = visibility(b.style);
  if (!C || v.hidden) return null;
  const el = <C p={b.props || {}} style={b.style} id={b.id} />;
  return v.cls ? <div className={v.cls}>{el}</div> : el;
}

function Section({ p, style, id }: { p: P; style?: P; id?: string }) {
  const edit = useEdit();
  const editing = !!edit?.editing;
  const kids = useContext(KidsCtx).get(id || '') ?? [];
  const cols = Math.min(3, Math.max(1, Math.round(+p.columns || 1)));
  const grid = ['', 'md:grid-cols-2', 'md:grid-cols-3'][cols - 1];
  const width = p.width === 'narrow' ? 'container-site max-w-4xl' : p.width === 'full' ? 'px-4 sm:px-8' : 'container-site';
  return (
    <Wrap id={p.anchor || undefined} style={style} className="section in-section">
      <div className={width}>
        <Head p={p} />
        <div className={`grid gap-8 lg:gap-12 ${grid}`}>
          {Array.from({ length: cols }, (_, ci) => {
            const mine = kids.filter((k) => Math.min(k.col || 0, cols - 1) === ci);
            return (
              <div key={ci} className="min-w-0 space-y-8">
                {mine.map((k, j) => {
                  if (!editing) return <Shown key={k.id} b={k} />;
                  const C = registry[k.type];
                  return (
                    <ChildFrame key={k.id} block={k} first={j === 0} last={j === mine.length - 1}>
                      <VisibilityChip style={k.style} />
                      {C ? <C p={k.props || {}} style={k.style} id={k.id} /> : <Placeholder>Unknown block type “{k.type}”.</Placeholder>}
                    </ChildFrame>
                  );
                })}
                {editing && id && (
                  <button type="button" onClick={() => edit!.requestAdd(0, { parent: id, col: ci })} className="w-full border border-dashed border-ember/60 py-4 text-xs font-semibold uppercase tracking-wider text-ember hover:bg-ember/5">
                    + Add to {cols > 1 ? `column ${ci + 1}` : 'this section'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Wrap>
  );
}

/** A reusable section: the blocks of a saved section page, shared by every page that uses it. */
function SavedSection({ p }: { p: P }) {
  const editing = useEditing();
  const { data, isLoading, error } = usePage(p.slug || '', !!p.slug);
  if (!p.slug) return editing ? <Placeholder>Choose a reusable section in the Content panel.</Placeholder> : null;
  if (isLoading) return editing ? <Placeholder>Loading reusable section…</Placeholder> : null;
  if (error || !data) return editing ? <Placeholder>This reusable section no longer exists.</Placeholder> : null;
  return (
    <>
      {editing && (
        <p className="bg-ink px-4 py-2 text-center text-xs text-paper">
          Reusable section “{data.title}”. Changes made there appear on every page that uses it.{' '}
          <a className="font-semibold text-ember underline" href={`/${p.slug}?edit=1`} target="_blank" rel="noreferrer">Edit it ↗</a>
        </p>
      )}
      <EditCtx.Provider value={null}><BlockRenderer blocks={data.blocks} /></EditCtx.Provider>
    </>
  );
}

/* ---------------- construction blocks ---------------- */
function Capabilities({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = p.items || [];
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        {!items.length && editing && <Placeholder>Add capabilities in the Content panel.</Placeholder>}
        <div className="grid gap-px bg-stone sm:grid-cols-2 lg:grid-cols-3 [&>*]:bg-white">
          {items.map((it, i) => (
            <div key={i} className="p-0">
              {it.image && <Img src={it.image} label={it.title} className="aspect-[16/10] w-full" />}
              <div className="p-8">
                <Txt p={p} k={`items.${i}.title`} as="h3" className="block font-display text-xl font-bold" />
                <Txt p={p} k={`items.${i}.text`} as="p" multiline className="mt-3 block text-graphite/75" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function SafetyRecord({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = (p.items || []).filter((x: P) => editing || x.value);
  return (
    <Wrap style={style} className="section bg-ink text-paper">
      <div className="container-site grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Txt p={p} k="eyebrow" as="p" className="eyebrow" />
          <Txt p={p} k="heading" as="h2" className="h-section block text-paper" />
          <Txt p={p} k="statement" as="p" multiline className="mt-5 block text-lg leading-relaxed text-paper/75" />
        </div>
        <div className="lg:col-span-7">
          {!items.length && editing && <p className="text-sm text-paper/60">Add safety figures in the Content panel. Only enter figures you can substantiate.</p>}
          <dl className="grid gap-px bg-paper/15 sm:grid-cols-2 [&>*]:bg-ink">
            {items.map((it, i) => (
              <div key={i} className="p-8">
                <Txt p={p} k={`items.${i}.value`} as="dd" className="block font-display text-4xl font-extrabold text-ember" />
                <Txt p={p} k={`items.${i}.label`} as="dt" className="mt-2 block text-sm font-semibold uppercase tracking-wider" />
                <Txt p={p} k={`items.${i}.note`} as="p" className="mt-2 block text-sm text-paper/60" />
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Wrap>
  );
}

function Timeline({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = p.items || [];
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-4xl">
        <Head p={p} />
        {!items.length && editing && <Placeholder>Add milestones in the Content panel.</Placeholder>}
        <ol className="relative border-l-2 border-stone pl-8">
          {items.map((it, i) => (
            <li key={i} className="relative pb-10 last:pb-0">
              <span className="absolute -left-[41px] top-1 grid h-5 w-5 place-items-center bg-ember text-[10px] font-bold text-white" aria-hidden="true">{i + 1}</span>
              <Txt p={p} k={`items.${i}.date`} as="p" className="block text-xs font-semibold uppercase tracking-wider text-concrete" />
              <Txt p={p} k={`items.${i}.title`} as="h3" className="block font-display text-xl font-bold" />
              <Txt p={p} k={`items.${i}.text`} as="p" multiline className="mt-2 block text-graphite/75" />
            </li>
          ))}
        </ol>
      </div>
    </Wrap>
  );
}

function BeforeAfter({ p, style }: { p: P; style?: P }) {
  const [pos, setPos] = useState(50);
  const ready = p.before && p.after;
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-5xl">
        <Head p={p} />
        {!ready ? <Placeholder>Choose a before and an after image in the Content panel.</Placeholder> : (
          <div className="relative aspect-[16/9] select-none overflow-hidden bg-stone">
            <Img src={p.after} label={p.afterLabel || 'After'} className="!absolute inset-0 h-full w-full" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
              <Img src={p.before} label={p.beforeLabel || 'Before'} className="!absolute inset-0 h-full w-full" />
            </div>
            <span className="absolute left-3 top-3 bg-ink/80 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-paper">{p.beforeLabel || 'Before'}</span>
            <span className="absolute right-3 top-3 bg-ink/80 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-paper">{p.afterLabel || 'After'}</span>
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }} />
            <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} aria-label="Compare before and after" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
          </div>
        )}
      </div>
    </Wrap>
  );
}

function Downloads({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = (p.items || []).filter((x: P) => editing || x.url);
  if (!items.length && !editing) return null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-4xl">
        <Head p={p} />
        {!items.length && <Placeholder>Add documents in the Content panel (upload PDFs in the Media library first).</Placeholder>}
        <ul className="divide-y divide-stone border-y border-stone">
          {items.map((it, i) => (
            <li key={i} className="flex items-center justify-between gap-6 py-5">
              <div>
                <Txt p={p} k={`items.${i}.label`} as="p" className="block font-display text-lg font-bold" />
                <Txt p={p} k={`items.${i}.description`} as="p" className="block text-sm text-graphite/70" />
              </div>
              {it.url && <a href={it.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-semibold uppercase tracking-wider text-ember">Download</a>}
            </li>
          ))}
        </ul>
      </div>
    </Wrap>
  );
}

/* ---------------- registry ---------------- */
import { ServicesList } from '../pages/services';
import { ProjectsList } from '../pages/projects';
import { IndustriesList } from '../pages/industries';
import { JobsList } from '../pages/careers';
import { BlogGrid } from '../pages/blog';
import { ContactBody, FaqsBody } from '../pages/core';
import { NoticesList, NoticeStrip, TendersList } from '../pages/notices';

/* ---------------- page header (inline-editable title area) ---------------- */
function PageHeader({ p, style }: { p: P; style?: P }) {
  return (
    <header className="relative isolate overflow-hidden bg-ink text-paper" style={{ backgroundColor: style?.background || undefined, textAlign: style?.align || undefined }}>
      {p.image && <Img src={p.image} className="!absolute inset-0 opacity-40" />}
      <div className="container-site relative py-20 sm:py-28">
        <Txt p={p} k="eyebrow" as="p" className="eyebrow" />
        <Txt p={p} k="title" as="h1" className="block max-w-4xl font-display text-4xl font-extrabold leading-[1.05] sm:text-6xl" />
        <Txt p={p} k="intro" as="p" multiline className="mt-6 block max-w-2xl text-lg text-paper/75" />
      </div>
    </header>
  );
}

/* ---------------- live listing (services, projects, tenders …) ---------------- */
function Listing({ p, style }: { p: P; style?: P }) {
  const limit = p.limit ? +p.limit : undefined;
  const body = (() => {
    switch (p.source) {
      case 'services': return <ServicesList />;
      case 'projects': return <ProjectsList />;
      case 'industries': return <IndustriesList />;
      case 'jobs': return <JobsList />;
      case 'news': return <BlogGrid type="news" />;
      case 'insights': return <BlogGrid type="insight" />;
      case 'faqs': return <FaqsBody />;
      case 'contact': return <ContactBody />;
      case 'notices': return <NoticesList limit={limit} />;
      case 'tenders': return <TendersList limit={limit} />;
      default: return <Placeholder>Choose what this list shows in the Content panel.</Placeholder>;
    }
  })();
  const manage: Record<string, string> = { services: 'services', projects: 'projects', industries: 'industries', jobs: 'jobs', news: 'blog', insights: 'blog', faqs: 'faqs', notices: 'notices', tenders: 'tenders' };
  return (
    <div style={{ backgroundColor: style?.background || undefined, paddingTop: style?.paddingTop ?? undefined, paddingBottom: style?.paddingBottom ?? undefined }}>
      {(p.heading || p.intro) && (
        <div className="container-site pt-16"><Head p={p} /></div>
      )}
      {body}
      {manage[p.source] && <EditNote label={`Manage ${p.source}`} to={`/admin/${manage[p.source]}`} />}
    </div>
  );
}

function NoticeTickerBlock({ p }: { p: P }) {
  return <NoticeStrip heading={p.heading} limit={p.limit ? +p.limit : 5} pinnedOnly={!!p.pinnedOnly} />;
}

const registry: Record<string, (a: { p: P; style?: P; id?: string }) => JSX.Element | null> = {
  hero: Hero,
  intro: Intro,
  richText: RichTextBlock,
  textImage: TextImage,
  twoColumn: TwoColumn,
  fullImage: FullImage,
  serviceGrid: ServiceGrid,
  projectGallery: ProjectGallery,
  featureList: FeatureList,
  industries: Industries,
  process: Process,
  stats: Stats,
  clients: Clients,
  testimonials: Testimonials,
  people: People,
  faq: Faq,
  video: Video,
  cta: Cta,
  contactForm: ContactFormBlock,
  html: Html,
  pageHeader: PageHeader,
  listing: Listing,
  noticeTicker: NoticeTickerBlock,
  section: Section,
  savedSection: SavedSection,
  capabilities: Capabilities,
  safetyRecord: SafetyRecord,
  timeline: Timeline,
  beforeAfter: BeforeAfter,
  downloads: Downloads,
};

export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  const edit = useEdit();
  const { tops, kids } = useMemo(() => {
    const ids = new Set(blocks.map((b) => b.id));
    const kids = new Map<string, Block[]>();
    const tops: Block[] = [];
    for (const b of blocks) {
      if (b.parent && ids.has(b.parent)) kids.set(b.parent, [...(kids.get(b.parent) || []), b]);
      else tops.push(b);
    }
    return { tops, kids };
  }, [blocks]);

  if (!edit?.editing) {
    return <KidsCtx.Provider value={kids}>{tops.map((b) => <Shown key={b.id} b={b} />)}</KidsCtx.Provider>;
  }
  return (
    <KidsCtx.Provider value={kids}>
      <div
        // Links and forms must not fire while editing.
        onClickCapture={(e) => { if ((e.target as HTMLElement).closest('a')) e.preventDefault(); }}
        onSubmitCapture={(e) => e.preventDefault()}
      >
        <InsertBar index={0} />
        {tops.map((b, i) => {
          const C = registry[b.type];
          return (
            <Fragment key={b.id}>
              <EditFrame block={b} index={i} count={tops.length}>
                <VisibilityChip style={b.style} />
                {C ? <C p={b.props || {}} style={b.style} id={b.id} /> : <Placeholder>Unknown block type “{b.type}”.</Placeholder>}
              </EditFrame>
              <InsertBar index={i + 1} />
            </Fragment>
          );
        })}
        {!tops.length && <Placeholder>This page is empty. Use “Add block” to start building.</Placeholder>}
      </div>
    </KidsCtx.Provider>
  );
}
