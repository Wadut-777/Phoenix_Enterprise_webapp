import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useBlog, useBlogs, type Blog } from '../lib/api';
import { Lightbox } from '../components/Lightbox';
import { Breadcrumbs, Empty, ErrorState, Img, Loading, PageHero, RichText, useSeo } from '../components/ui';
import { NotFound } from './core';

const fmt = (d: string) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

function Card({ b, base, big }: { b: Blog; base: string; big?: boolean }) {
  return (
    <Link to={`${base}/${b.slug}`} className={`group block ${big ? 'md:col-span-2' : ''}`}>
      <Img src={b.coverImage} alt={b.coverAlt} className={`w-full ${big ? 'aspect-[16/9] md:aspect-[2/1]' : 'aspect-[16/10]'}`} />
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-concrete">{fmt(b.publishedAt)}</p>
      <h2 className={`mt-2 font-display font-bold group-hover:text-ember ${big ? 'text-2xl md:text-3xl' : 'text-xl'}`}>{b.title}</h2>
      {b.excerpt && <p className="mt-3 text-sm text-graphite/75">{b.excerpt}</p>}
    </Link>
  );
}

export function BlogGrid({ type }: { type: 'news' | 'insight' }) {
  const base = type === 'news' ? '/news' : '/insights';
  const { data, isLoading, error, refetch } = useBlogs(type);
  const items = data?.items || [];
  const lead = items.find((b) => b.featured) || null;
  const rest = lead ? items.filter((b) => b !== lead) : items;
  return (
    <section className="section">
      <div className="container-site">
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !items.length ? <Empty>Nothing published yet. Please check back soon.</Empty> : (
          <>
            {lead && (
              <Link to={`${base}/${lead.slug}`} className="group mb-14 grid items-center gap-8 bg-stone md:grid-cols-5">
                <Img src={lead.coverImage} alt={lead.coverAlt} className="aspect-[16/10] w-full md:col-span-3 md:h-full md:aspect-auto md:min-h-[22rem]" />
                <div className="p-6 md:col-span-2 md:p-10">
                  <p className="eyebrow">Featured · {fmt(lead.publishedAt)}</p>
                  <h2 className="mt-3 font-display text-2xl font-extrabold group-hover:text-ember md:text-3xl">{lead.title}</h2>
                  {lead.excerpt && <p className="mt-4 text-graphite/80">{lead.excerpt}</p>}
                  <span className="mt-6 inline-block text-sm font-semibold text-ember">Read the story →</span>
                </div>
              </Link>
            )}
            <div className="grid grid-flow-dense gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((b, i) => <Card key={b.slug} b={b} base={base} big={i % 3 === 0 && rest.length > 3} />)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

const IMG_TOKEN = /^\[\[image\s+(\d+)\]\]$/i;

function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const cls = 'border border-stone px-4 py-2 text-xs font-semibold uppercase tracking-wider hover:border-ember hover:text-ember';
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('Copy this link:', url); }
  };
  return (
    <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-stone pt-6">
      <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-concrete">Share</span>
      <a className={cls} target="_blank" rel="noreferrer noopener" href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}>WhatsApp</a>
      <a className={cls} target="_blank" rel="noreferrer noopener" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}>LinkedIn</a>
      <button type="button" className={cls} onClick={copy} aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</button>
    </div>
  );
}

function Body({ b }: { b: Blog }) {
  const imgs = b.articleImages || [];
  const blocks: ({ t: 'text'; lines: string[] } | { t: 'img'; n: number })[] = [];
  for (const l of b.content || []) {
    const m = IMG_TOKEN.exec(l.trim());
    if (m) { if (imgs[+m[1] - 1]?.image) blocks.push({ t: 'img', n: +m[1] - 1 }); continue; }
    const last = blocks[blocks.length - 1];
    if (last && last.t === 'text') last.lines.push(l); else blocks.push({ t: 'text', lines: [l] });
  }
  return (
    <>
      {blocks.map((x, i) => {
        if (x.t === 'text') return <RichText key={i} lines={x.lines} className={i ? 'mt-8' : ''} />;
        const im = imgs[x.n];
        return (
          <figure key={i} className={`my-10 ${im.wide ? 'lg:-mx-24' : ''}`}>
            <img src={im.image} alt={im.alt || im.caption || ''} loading="lazy" decoding="async" className="h-auto w-full" />
            {im.caption && <figcaption className="mt-3 text-sm text-concrete">{im.caption}</figcaption>}
          </figure>
        );
      })}
    </>
  );
}

export function BlogPost({ type }: { type: 'news' | 'insight' }) {
  const { slug = '' } = useParams();
  const { data: b, isLoading, error, refetch } = useBlog(slug);
  const [open, setOpen] = useState<number | null>(null);
  const label = type === 'news' ? 'News & Updates' : 'Insights';
  const base = type === 'news' ? '/news' : '/insights';
  useSeo({
    seo: b?.seo, title: b?.title, description: b?.excerpt, image: b?.coverImage,
    jsonLd: b && { '@context': 'https://schema.org', '@type': 'Article', headline: b.title, datePublished: b.publishedAt, ...(b.author ? { author: { '@type': 'Person', name: b.author } } : {}) },
  });
  if (isLoading) return <Loading />;
  if (error?.status === 404) return <NotFound />;
  if (error || !b) return <ErrorState onRetry={refetch} />;
  const gallery = (b.gallery || []).filter((g) => g.image);
  return (
    <>
      <PageHero eyebrow={fmt(b.publishedAt)} title={b.title} intro={b.excerpt} image={b.coverImage} />
      <Breadcrumbs trail={[{ label, to: base }, { label: b.title }]} />
      <article className="section"><div className="container-site max-w-3xl">
        {b.author && <p className="mb-4 text-sm text-concrete">By {b.author}</p>}
        {!!b.tags?.length && (
          <ul className="mb-8 flex flex-wrap gap-2" aria-label="Tags">
            {b.tags.map((t) => <li key={t} className="bg-stone px-3 py-1 text-xs font-semibold uppercase tracking-wider text-graphite">{t}</li>)}
          </ul>
        )}
        {b.coverCaption && <p className="mb-8 text-sm italic text-concrete">{b.coverCaption}</p>}
        <Body b={b} />
        {!!gallery.length && (
          <section className="mt-14" aria-label="Photo gallery">
            <h2 className="mb-4 font-display text-2xl font-bold">Photo gallery</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gallery.map((g, i) => (
                <button key={`${g.image}-${i}`} type="button" onClick={() => setOpen(i)} aria-label={`Enlarge: ${g.caption || 'photo'}`} className="group block overflow-hidden">
                  <Img src={g.image} alt={g.caption} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" />
                </button>
              ))}
            </div>
          </section>
        )}
        <ShareBar title={b.title} />
      </div></article>
      {!!b.related?.length && (
        <section className="section bg-stone/50" aria-label="Related stories">
          <div className="container-site">
            <h2 className="mb-8 font-display text-2xl font-bold">Related stories</h2>
            <div className="grid gap-x-8 gap-y-12 md:grid-cols-3">{b.related.map((r) => <Card key={r.slug} b={r} base={base} />)}</div>
          </div>
        </section>
      )}
      {open !== null && <Lightbox photos={gallery} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
    </>
  );
}
