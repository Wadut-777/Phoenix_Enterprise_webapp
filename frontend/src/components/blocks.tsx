import { Fragment, createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  api as apiFetch, useTenders, useCategories, useClients, useFaqs, useIndustries, usePage, useProjects, useServices, useTestimonials,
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

/* ---------------- certifications, gallery, facts ---------------- */
function Certifications({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = p.items || [];
  if (!items.length && !editing) return null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        {!items.length && <Placeholder>Add the certificates and registrations you hold in the Content panel.</Placeholder>}
        <div className="grid gap-px bg-stone sm:grid-cols-2 lg:grid-cols-4 [&>*]:bg-white">
          {items.map((it, i) => (
            <div key={i} className="flex flex-col p-6">
              {it.image && <Img src={it.image} label={it.title} className="mb-4 h-16 w-full object-contain" />}
              <Txt p={p} k={`items.${i}.title`} as="h3" className="block font-display text-lg font-bold" />
              <Txt p={p} k={`items.${i}.issuer`} as="p" className="mt-1 block text-sm text-graphite/70" />
              {(it.number || editing) && <p className="mt-3 text-xs text-concrete">No. <Txt p={p} k={`items.${i}.number`} as="span" /></p>}
              {(it.validUntil || editing) && <p className="text-xs text-concrete">Valid until <Txt p={p} k={`items.${i}.validUntil`} as="span" /></p>}
              {it.file && <a href={it.file} target="_blank" rel="noopener noreferrer" className="mt-4 text-xs font-semibold uppercase tracking-wider text-ember">View certificate</a>}
            </div>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

function Gallery({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = (p.items || []).filter((x: P) => x.image);
  const cats = Array.from(new Set(items.map((x) => (x.category || '').trim()).filter(Boolean)));
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const shown = items.filter((x) => !cat || (x.category || '').trim() === cat);
  const move = (d: number) => setOpen((o) => (o === null ? o : (o + d + shown.length) % shown.length));
  if (!items.length && !editing) return null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        {!items.length && <Placeholder>Add photos in the Content panel.</Placeholder>}
        {cats.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter photos">
            {['', ...cats].map((c) => (
              <button key={c || 'all'} aria-pressed={cat === c} onClick={() => setCat(c)} className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider ${cat === c ? 'bg-ink text-paper' : 'bg-stone hover:bg-ink/10'}`}>{c || 'All'}</button>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((it, i) => (
            <button key={`${it.image}-${i}`} type="button" onClick={() => !editing && setOpen(i)} aria-label={`Enlarge: ${it.caption || 'photo'}`} className="group relative block overflow-hidden text-left">
              <Img src={it.image} label={it.caption} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" />
              {it.caption && <span className="absolute inset-x-0 bottom-0 bg-ink/70 px-3 py-2 text-xs text-paper">{it.caption}</span>}
            </button>
          ))}
        </div>
      </div>
      {open !== null && shown[open] && (
        <div
          role="dialog" aria-modal="true" aria-label="Photo viewer" tabIndex={-1} ref={(el) => el?.focus()}
          className="fixed inset-0 z-[90] grid place-items-center bg-ink/95 p-4 outline-none"
          onClick={() => setOpen(null)}
          onKeyDown={(e) => { if (e.key === 'Escape') setOpen(null); if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}
        >
          <button className="absolute right-5 top-5 text-4xl text-paper" aria-label="Close" onClick={() => setOpen(null)}>×</button>
          {shown.length > 1 && <>
            <button className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-4xl text-paper" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); move(-1); }}>‹</button>
            <button className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-4xl text-paper" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); move(1); }}>›</button>
          </>}
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <img src={shown[open].image} alt={shown[open].caption || ''} className="max-h-[80vh] w-auto object-contain" />
            {shown[open].caption && <figcaption className="mt-3 text-center text-sm text-paper/80">{shown[open].caption}</figcaption>}
          </figure>
        </div>
      )}
    </Wrap>
  );
}

function ProjectFacts({ p, style }: { p: P; style?: P }) {
  const editing = useEditing();
  const items: P[] = (p.items || []).filter((x: P) => editing || x.value);
  if (!items.length && !editing) return null;
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        {(p.heading || editing) && <Txt p={p} k="heading" as="h2" className="h-section mb-8 block" />}
        <dl className="grid gap-px bg-stone sm:grid-cols-2 lg:grid-cols-3 [&>*]:bg-white">
          {items.map((it, i) => (
            <div key={i} className="p-6">
              <Txt p={p} k={`items.${i}.label`} as="dt" className="block text-xs font-semibold uppercase tracking-wider text-concrete" />
              <Txt p={p} k={`items.${i}.value`} as="dd" className="mt-1 block font-display text-xl font-bold" />
            </div>
          ))}
        </dl>
      </div>
    </Wrap>
  );
}

/* ---------------- quote wizard ---------------- */
const apiPost = (path: string, body: unknown) => apiFetch(path, { method: 'POST', body: JSON.stringify(body) });

function QuoteWizard({ p, style }: { p: P; style?: P }) {
  const services = useServices();
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ service: '', scale: '', location: '', timeline: '', details: '', name: '', email: '', phone: '', company: '', website: '' });
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'done' | 'error'; message?: string }>({ kind: 'idle' });
  const set = (k: keyof typeof v, val: string) => setV((o) => ({ ...o, [k]: val }));
  const steps = ['Service', 'Scale', 'Location & timing', 'Your details'];
  const chip = (active: boolean) => `border px-4 py-3 text-left text-sm font-semibold transition-colors ${active ? 'border-ember bg-ember/10' : 'border-stone hover:border-ember'}`;
  const scale: string[] = p.scaleOptions?.length ? p.scaleOptions : [];
  const timeline: string[] = p.timelineOptions?.length ? p.timelineOptions : [];
  const canNext = [!!v.service, !!v.scale || !scale.length, !!v.location.trim(), !!v.name.trim() && /\S+@\S+\.\S+/.test(v.email)][step];

  async function submit() {
    setState({ kind: 'sending' });
    const message = [
      `Quote request`, `Service: ${v.service}`, v.scale && `Project size: ${v.scale}`, `Location: ${v.location}`,
      v.timeline && `Timeline: ${v.timeline}`, v.details && `Details: ${v.details}`,
    ].filter(Boolean).join('\n');
    try {
      await apiPost('/enquiries', { name: v.name, email: v.email, phone: v.phone, company: v.company, service: v.service, message, source: 'quote-wizard', website: v.website });
      setState({ kind: 'done' });
    } catch (e: any) { setState({ kind: 'error', message: e?.message || 'Could not send your request.' }); }
  }

  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-3xl">
        <Head p={p} />
        {state.kind === 'done' ? (
          <div role="status" className="border border-ember bg-white p-8">
            <p className="font-display text-2xl font-bold">Thank you.</p>
            <p className="mt-2 text-graphite/80">Your request has been received. Our team will get back to you shortly.</p>
          </div>
        ) : (
          <div className="border border-stone bg-white p-6 sm:p-10">
            <ol className="mb-8 flex gap-2 text-[11px] font-semibold uppercase tracking-wider" aria-label="Progress">
              {steps.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} className={`flex-1 border-t-4 pt-2 ${i <= step ? 'border-ember text-ink' : 'border-stone text-concrete'}`}>{i + 1}. {s}</li>)}
            </ol>
            <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set('website', e.target.value)} /></label></div>
            {step === 0 && (
              <fieldset><legend className="label">What do you need?</legend>
                {services.isLoading ? <Loading /> : <div className="grid gap-3 sm:grid-cols-2">
                  {[...(services.data?.items.map((s) => s.title) ?? []), 'Something else'].map((t) => <button key={t} type="button" aria-pressed={v.service === t} onClick={() => set('service', t)} className={chip(v.service === t)}>{t}</button>)}
                </div>}
              </fieldset>
            )}
            {step === 1 && (
              <fieldset><legend className="label">Approximate project size</legend>
                {scale.length ? <div className="grid gap-3 sm:grid-cols-2">{scale.map((t) => <button key={t} type="button" aria-pressed={v.scale === t} onClick={() => set('scale', t)} className={chip(v.scale === t)}>{t}</button>)}</div> : <p className="text-sm text-concrete">No size options configured.</p>}
              </fieldset>
            )}
            {step === 2 && (
              <div className="space-y-5">
                <div><label className="label" htmlFor="qw-loc">Project location *</label><input id="qw-loc" className="field" value={v.location} onChange={(e) => set('location', e.target.value)} /></div>
                {!!timeline.length && <fieldset><legend className="label">When do you want to start?</legend><div className="grid gap-3 sm:grid-cols-2">{timeline.map((t) => <button key={t} type="button" aria-pressed={v.timeline === t} onClick={() => set('timeline', t)} className={chip(v.timeline === t)}>{t}</button>)}</div></fieldset>}
                <div><label className="label" htmlFor="qw-det">Anything else we should know?</label><textarea id="qw-det" rows={3} className="field" value={v.details} onChange={(e) => set('details', e.target.value)} /></div>
              </div>
            )}
            {step === 3 && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="qw-name">Name *</label><input id="qw-name" className="field" autoComplete="name" value={v.name} onChange={(e) => set('name', e.target.value)} /></div>
                <div><label className="label" htmlFor="qw-email">Email *</label><input id="qw-email" type="email" className="field" autoComplete="email" value={v.email} onChange={(e) => set('email', e.target.value)} /></div>
                <div><label className="label" htmlFor="qw-phone">Phone</label><input id="qw-phone" className="field" autoComplete="tel" value={v.phone} onChange={(e) => set('phone', e.target.value)} /></div>
                <div><label className="label" htmlFor="qw-co">Company</label><input id="qw-co" className="field" value={v.company} onChange={(e) => set('company', e.target.value)} /></div>
              </div>
            )}
            {state.kind === 'error' && <p role="alert" className="mt-4 text-sm text-red-700">{state.message}</p>}
            <div className="mt-8 flex justify-between gap-3">
              <button type="button" className="btn-outline text-ink disabled:opacity-40" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
              {step < 3
                ? <button type="button" className="btn-primary disabled:opacity-50" disabled={!canNext} onClick={() => setStep(step + 1)}>Next</button>
                : <button type="button" className="btn-primary disabled:opacity-50" disabled={!canNext || state.kind === 'sending'} onClick={submit}>{state.kind === 'sending' ? 'Sending…' : 'Send request'}</button>}
            </div>
          </div>
        )}
      </div>
    </Wrap>
  );
}

/* ---------------- project map ---------------- */
function ProjectMap({ p, style }: { p: P; style?: P }) {
  const { data, isLoading, error, refetch } = useProjects({ limit: 60 });
  const pts = (data?.items ?? []).filter((x) => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
  const [sel, setSel] = useState(0);
  const cur = pts[Math.min(sel, Math.max(pts.length - 1, 0))];
  const zoom = Math.min(18, Math.max(1, Math.round(+p.zoom || 13)));
  // OpenStreetMap embeds a bounding box; this one is sized from the zoom level.
  const d = 360 / 2 ** zoom * 1.5;
  const src = cur ? `https://www.openstreetmap.org/export/embed.html?bbox=${cur.longitude! - d},${cur.latitude! - d / 2},${cur.longitude! + d},${cur.latitude! + d / 2}&layer=mapnik&marker=${cur.latitude},${cur.longitude}` : '';
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !pts.length ? <Empty>No project locations yet. Add latitude and longitude to projects in the CMS.</Empty> : (
          <div className="grid gap-px bg-stone lg:grid-cols-[320px_1fr] [&>*]:bg-white">
            <ul className="max-h-[480px] divide-y divide-stone overflow-y-auto">
              {pts.map((x, i) => (
                <li key={x._id}>
                  <button type="button" aria-pressed={i === sel} onClick={() => setSel(i)} className={`block w-full p-4 text-left ${i === sel ? 'bg-ember/10' : 'hover:bg-paper'}`}>
                    <span className="block font-display font-bold">{x.title}</span>
                    {x.location && <span className="block text-sm text-concrete">{x.location}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div>
              <iframe title={`Map: ${cur?.title}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-[480px] w-full border-0" />
              <p className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <Link to={`/projects/${cur?.slug}`} className="font-semibold text-ember">View project</Link>
                <a className="text-concrete underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${cur?.latitude}&mlon=${cur?.longitude}#map=${zoom}/${cur?.latitude}/${cur?.longitude}`}>Open larger map</a>
              </p>
            </div>
          </div>
        )}
      </div>
    </Wrap>
  );
}

/* ---------------- vendor registration ---------------- */
function VendorRegistration({ p, style }: { p: P; style?: P }) {
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'done' | 'error'; message?: string; reference?: string; fields?: Record<string, string[]> }>({ kind: 'idle' });
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const files = fd.getAll('documents').filter((f): f is File => f instanceof File && f.size > 0);
    if (files.some((f) => f.size > 5 * 1024 * 1024)) return setState({ kind: 'error', message: 'Each document must be 5 MB or smaller.' });
    if (files.length > 5) return setState({ kind: 'error', message: 'Attach at most 5 documents.' });
    setState({ kind: 'sending' });
    try {
      const r = await apiFetch<{ reference?: string }>('/vendors/register', { method: 'POST', body: fd });
      form.reset();
      setState({ kind: 'done', reference: r.reference });
    } catch (err: any) { setState({ kind: 'error', message: err?.message, fields: err?.fields }); }
  }
  const f = state.fields;
  const err = (k: string) => f?.[k] && <p className="mt-1 text-xs text-red-700">{f[k][0]}</p>;
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-3xl">
        <Head p={p} />
        {state.kind === 'done' ? (
          <div role="status" className="border border-ember bg-white p-8">
            <p className="font-display text-2xl font-bold">Registration received.</p>
            <p className="mt-2 text-graphite/80">Our procurement team will review your details and documents.</p>
            {state.reference && <p className="mt-4 text-sm">Reference: <strong className="font-mono">{state.reference}</strong></p>}
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="grid gap-5 border border-stone bg-white p-6 sm:grid-cols-2 sm:p-10">
            <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="vr-co">Company name *</label><input id="vr-co" name="company" required className="field" autoComplete="organization" />{err('company')}</div>
            <div><label className="label" htmlFor="vr-name">Contact person *</label><input id="vr-name" name="contactName" required className="field" autoComplete="name" />{err('contactName')}</div>
            <div><label className="label" htmlFor="vr-email">Email *</label><input id="vr-email" type="email" name="email" required className="field" autoComplete="email" />{err('email')}</div>
            <div><label className="label" htmlFor="vr-phone">Phone</label><input id="vr-phone" name="phone" className="field" autoComplete="tel" /></div>
            <div><label className="label" htmlFor="vr-reg">Registration / tax number</label><input id="vr-reg" name="registrationNo" className="field" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="vr-addr">Address</label><textarea id="vr-addr" name="address" rows={2} className="field" autoComplete="street-address" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="vr-cat">What do you supply or do? (comma separated)</label><input id="vr-cat" name="categories" className="field" placeholder="e.g. Steel, Electrical works, Plant hire" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="vr-exp">Relevant experience</label><textarea id="vr-exp" name="experience" rows={4} className="field" /></div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="vr-docs">Supporting documents (PDF, DOC or DOCX, up to 5 files, 5 MB each)</label>
              <input id="vr-docs" type="file" name="documents" multiple accept=".pdf,.doc,.docx" className="field file:mr-4 file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:text-paper" />
            </div>
            {state.kind === 'error' && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{state.message}</p>}
            <div className="sm:col-span-2"><button type="submit" disabled={state.kind === 'sending'} className="btn-primary disabled:opacity-60">{state.kind === 'sending' ? 'Submitting…' : 'Submit registration'}</button></div>
          </form>
        )}
      </div>
    </Wrap>
  );
}

/* ---------------- tender calendar ---------------- */
function TenderCalendar({ p, style }: { p: P; style?: P }) {
  const { data, isLoading, error, refetch } = useTenders({ limit: 100 });
  const now = new Date();
  const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const first = new Date(cur.y, cur.m, 1);
  const days = new Date(cur.y, cur.m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // week starts on Monday
  const byDay = new Map<number, NonNullable<typeof data>['items']>();
  for (const t of data?.items ?? []) {
    if (!t.closingDate) continue;
    const c = new Date(t.closingDate);
    if (c.getFullYear() === cur.y && c.getMonth() === cur.m) byDay.set(c.getDate(), [...(byDay.get(c.getDate()) || []), t]);
  }
  const shift = (d: number) => setCur(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() }; });
  const today = now.getFullYear() === cur.y && now.getMonth() === cur.m ? now.getDate() : -1;
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => i - lead + 1);
  return (
    <Wrap style={style} className="section">
      <div className="container-site">
        <Head p={p} />
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <button className="btn-outline !px-4 !py-2 text-ink" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
              <p className="font-display text-xl font-bold" aria-live="polite">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
              <button className="btn-outline !px-4 !py-2 text-ink" onClick={() => shift(1)} aria-label="Next month">›</button>
            </div>
            <div className="grid grid-cols-7 gap-px bg-stone text-xs [&>*]:bg-white">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="p-2 text-center font-semibold uppercase tracking-wider text-concrete">{d}</div>)}
              {cells.map((d, i) => {
                const ok = d >= 1 && d <= days;
                return (
                  <div key={i} className={`min-h-[72px] p-1.5 sm:min-h-[96px] ${ok ? '' : '!bg-paper'} ${d === today ? 'outline outline-2 -outline-offset-2 outline-ember' : ''}`}>
                    {ok && <span className="text-concrete">{d}</span>}
                    {ok && byDay.get(d)?.map((t) => (
                      <Link key={t._id} to={`/tenders/${t.slug}`} title={t.title} className={`mt-1 block truncate px-1.5 py-1 text-[11px] font-semibold ${t.effectiveStatus === 'open' ? 'bg-green-700 text-white' : 'bg-stone text-graphite'}`}>{t.tenderNo || t.title}</Link>
                    ))}
                  </div>
                );
              })}
            </div>
            {!byDay.size && <p className="mt-4 text-sm text-concrete">No tenders close this month.</p>}
            <p className="mt-3 text-xs text-concrete"><span className="mr-1 inline-block h-2.5 w-2.5 bg-green-700 align-middle" /> Open · <span className="mr-1 inline-block h-2.5 w-2.5 bg-stone align-middle" /> Closed or awarded</p>
          </>
        )}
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
import { NoticesList, NoticeStrip, SubscribeBox, TendersList } from '../pages/notices';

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

function Subscribe({ p, style }: { p: P; style?: P }) {
  const topics = [p.notices !== false && 'notices', p.tenders !== false && 'tenders'].filter(Boolean) as ('notices' | 'tenders')[];
  return (
    <Wrap style={style} className="section">
      <div className="container-site max-w-2xl"><SubscribeBox topics={topics.length ? topics : ['notices']} heading={p.heading || 'Get alerts by email'} /></div>
    </Wrap>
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
  certifications: Certifications,
  gallery: Gallery,
  projectFacts: ProjectFacts,
  quoteWizard: QuoteWizard,
  projectMap: ProjectMap,
  tenderCalendar: TenderCalendar,
  subscribe: Subscribe,
  vendorRegistration: VendorRegistration,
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
              <InsertBar index={i + 1} last={i === tops.length - 1} />
            </Fragment>
          );
        })}
        {!tops.length && (
          <div className="container-site py-16 text-center">
            <p className="text-concrete">This page is empty.</p>
            <button type="button" onClick={() => edit.requestAdd(0)} className="mt-4 bg-ember px-6 py-3 text-sm font-semibold text-white hover:bg-ember-dark">+ Add your first block</button>
          </div>
        )}
      </div>
    </KidsCtx.Provider>
  );
}
