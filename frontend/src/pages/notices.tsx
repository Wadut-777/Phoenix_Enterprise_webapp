import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useNotice, useNotices, useTender, useTenders, type FileLink, type Tender } from '../lib/api';
import { Arrow, Breadcrumbs, Empty, ErrorState, Loading, PageHero, RichText, useSeo } from '../components/ui';
import { NotFound } from './core';

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const fmtTime = (d?: string) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

function Files({ items, title = 'Downloads' }: { items?: FileLink[]; title?: string }) {
  const files = (items || []).filter((f) => f.url);
  if (!files.length) return null;
  return (
    <div className="mt-10">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <ul className="mt-4 divide-y divide-stone border-y border-stone">
        {files.map((f, i) => (
          <li key={i}>
            <a href={f.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 py-4 hover:text-ember">
              <span>{f.label || f.url.split('/').pop()}</span>
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-ember">Download</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Tag = ({ children, tone = 'stone' }: { children: React.ReactNode; tone?: 'stone' | 'ember' | 'green' }) => (
  <span className={`inline-block px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${tone === 'ember' ? 'bg-ember text-white' : tone === 'green' ? 'bg-green-700 text-white' : 'bg-stone text-graphite'}`}>{children}</span>
);

/* ---------- notices ---------- */
export function NoticesList({ limit }: { limit?: number }) {
  const [category, setCategory] = useState('');
  const { data, isLoading, error, refetch } = useNotices({ category, limit });
  return (
    <section className="section">
      <div className="container-site max-w-5xl">
        {!!data?.categories?.length && data.categories.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {['', ...data.categories].map((c) => (
              <button key={c || 'all'} aria-pressed={category === c} onClick={() => setCategory(c)} className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider ${category === c ? 'bg-ink text-paper' : 'bg-stone hover:bg-ink/10'}`}>{c || 'All'}</button>
            ))}
          </div>
        )}
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !data?.items.length ? <Empty>No notices at the moment.</Empty> : (
          <ul className="divide-y divide-stone border-y border-stone">
            {data.items.map((n) => (
              <li key={n.slug}>
                <Link to={`/notices/${n.slug}`} className="group flex items-start justify-between gap-6 py-6">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-concrete">
                      <span>{fmt(n.noticeDate)}</span><Tag>{n.category}</Tag>
                      {n.pinned && <Tag tone="ember">Pinned</Tag>}{n.important && <Tag tone="ember">Important</Tag>}
                      {!!n.attachments?.length && <span>{n.attachments.length} attachment{n.attachments.length > 1 ? 's' : ''}</span>}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-bold group-hover:text-ember">{n.title}</h3>
                    {n.summary && <p className="mt-2 text-graphite/75">{n.summary}</p>}
                  </div>
                  <Arrow className="mt-2 h-5 w-5 shrink-0 text-ember transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function NoticeDetail() {
  const { slug = '' } = useParams();
  const { data: n, isLoading, error, refetch } = useNotice(slug);
  useSeo({ seo: n?.seo, title: n?.title, description: n?.summary });
  if (isLoading) return <Loading />;
  if (error?.status === 404) return <NotFound />;
  if (error || !n) return <ErrorState onRetry={refetch} />;
  return (
    <>
      <PageHero eyebrow={`${n.category} · ${fmt(n.noticeDate)}`} title={n.title} intro={n.summary} />
      <Breadcrumbs trail={[{ label: 'Notices', to: '/notices' }, { label: n.title }]} />
      <article className="section"><div className="container-site max-w-3xl">
        <RichText lines={n.content} />
        <Files items={n.attachments} title="Attachments" />
        <Link to="/notices" className="btn-outline mt-12 inline-flex text-ink">All notices</Link>
      </div></article>
    </>
  );
}

/** Compact strip of pinned/latest notices for the home page. */
export function NoticeStrip({ heading, limit = 5, pinnedOnly }: { heading?: string; limit?: number; pinnedOnly?: boolean }) {
  const { data, isLoading, error } = useNotices({ pinned: pinnedOnly, limit });
  if (isLoading || error) return null;
  if (!data?.items.length) return null;
  return (
    <div className="border-b border-stone bg-white">
      <div className="container-site flex flex-col gap-3 py-4 md:flex-row md:items-center md:gap-8">
        <p className="shrink-0 text-xs font-bold uppercase tracking-widest text-ember">{heading || 'Notices'}</p>
        <ul className="flex flex-1 flex-col gap-2 text-sm md:flex-row md:flex-wrap md:gap-x-8">
          {data.items.map((n) => (
            <li key={n.slug}><Link to={`/notices/${n.slug}`} className="hover:text-ember"><span className="text-concrete">{fmt(n.noticeDate)}</span> · {n.title}</Link></li>
          ))}
        </ul>
        <Link to="/notices" className="shrink-0 text-xs font-semibold uppercase tracking-wider text-ember">View all</Link>
      </div>
    </div>
  );
}

/* ---------- tenders ---------- */
const statusTag = (t: Tender) =>
  t.effectiveStatus === 'open' ? <Tag tone="green">Open</Tag> : t.effectiveStatus === 'awarded' ? <Tag>Awarded</Tag> : t.effectiveStatus === 'cancelled' ? <Tag>Cancelled</Tag> : <Tag>Closed</Tag>;

export function TendersList({ limit }: { limit?: number }) {
  const [status, setStatus] = useState('');
  const { data, isLoading, error, refetch } = useTenders({ status, limit });
  const tab = (v: string, label: string) => (
    <button key={v} aria-pressed={status === v} onClick={() => setStatus(v)} className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider ${status === v ? 'bg-ink text-paper' : 'bg-stone hover:bg-ink/10'}`}>{label}</button>
  );
  return (
    <section className="section">
      <div className="container-site max-w-5xl">
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter tenders">{tab('', 'All')}{tab('open', 'Open')}{tab('closed', 'Closed / awarded')}</div>
        {isLoading ? <Loading /> : error ? <ErrorState onRetry={refetch} /> : !data?.items.length ? <Empty>No tenders to show.</Empty> : (
          <ul className="divide-y divide-stone border-y border-stone">
            {data.items.map((t) => (
              <li key={t.slug}>
                <Link to={`/tenders/${t.slug}`} className="group grid gap-4 py-6 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-concrete">
                      {statusTag(t)}{t.tenderNo && <span>Ref: {t.tenderNo}</span>}<Tag>{t.category}</Tag>
                    </p>
                    <h3 className="mt-2 font-display text-xl font-bold group-hover:text-ember">{t.title}</h3>
                    {t.summary && <p className="mt-2 text-graphite/75">{t.summary}</p>}
                  </div>
                  <dl className="text-sm md:text-right">
                    <dt className="text-xs uppercase tracking-wider text-concrete">Published</dt><dd>{fmt(t.publishedAt)}</dd>
                    {t.closingDate && <><dt className="mt-2 text-xs uppercase tracking-wider text-concrete">Closing</dt><dd className="font-semibold">{fmtTime(t.closingDate)}</dd></>}
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function TenderDetail() {
  const { slug = '' } = useParams();
  const { data: t, isLoading, error, refetch } = useTender(slug);
  useSeo({ seo: t?.seo, title: t?.title, description: t?.summary });
  if (isLoading) return <Loading />;
  if (error?.status === 404) return <NotFound />;
  if (error || !t) return <ErrorState onRetry={refetch} />;
  const facts: [string, string | undefined][] = [
    ['Tender reference', t.tenderNo], ['Category', t.category], ['Published', fmt(t.publishedAt)],
    ['Pre-bid meeting', fmtTime(t.preBidDate)], ['Closing date', fmtTime(t.closingDate)],
    ['Estimated value', t.estimatedValue], ['EMD / bid security', t.emd], ['Location', t.location],
    ['Contact', [t.contactPerson, t.contactEmail].filter(Boolean).join(' · ')],
  ];
  return (
    <>
      <PageHero eyebrow={t.effectiveStatus === 'open' ? 'Open tender' : 'Tender'} title={t.title} intro={t.summary} />
      <Breadcrumbs trail={[{ label: 'Tenders', to: '/tenders' }, { label: t.title }]} />
      <article className="section"><div className="container-site grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="mb-6">{statusTag(t)}</p>
          {t.effectiveStatus === 'closed' && t.status === 'open' && <p className="mb-6 border border-stone bg-paper p-4 text-sm">The closing date has passed. This tender is no longer accepting submissions.</p>}
          <RichText lines={t.content} />
          {t.outcomeNote && <p className="mt-8 border-l-4 border-ember bg-paper p-5">{t.outcomeNote}</p>}
          <Files items={t.documents} title="Tender documents" />
          {!!t.corrigenda?.length && (
            <div className="mt-10">
              <h2 className="font-display text-xl font-bold">Corrigenda &amp; updates</h2>
              <ul className="mt-4 divide-y divide-stone border-y border-stone">
                {t.corrigenda.map((c, i) => (
                  <li key={i} className="flex justify-between gap-4 py-4"><span>{c.title}{c.date ? ` · ${fmt(c.date)}` : ''}</span>{c.url && <a className="text-xs font-semibold uppercase tracking-wider text-ember" href={c.url} target="_blank" rel="noopener noreferrer">Download</a>}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <aside className="lg:col-span-5">
          <dl className="space-y-4 border border-stone bg-white p-8">
            {facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </aside>
      </div></article>
    </>
  );
}
