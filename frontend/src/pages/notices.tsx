import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError, useNotice, useNotices, useTender, useTenders, type FileLink, type Tender } from '../lib/api';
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

const DAY = 86_400_000;
/** "Closing soon" means an open tender closing within a week. */
const closingSoon = (t: Tender) => t.effectiveStatus === 'open' && !!t.closingDate && new Date(t.closingDate).getTime() - Date.now() < 7 * DAY;

function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), everyMs); return () => clearInterval(id); }, [everyMs]);
  return now;
}

function Countdown({ to }: { to: string }) {
  const now = useNow();
  const ms = new Date(to).getTime() - now;
  if (ms <= 0) return <>Closed</>;
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return <>{d ? `${d} day${d > 1 ? 's' : ''} ${h} h left` : h ? `${h} h ${m} min left` : `${m} min left`}</>;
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
        <div className="mt-12"><SubscribeBox topics={['notices']} /></div>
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
  t.effectiveStatus === 'open' ? <><Tag tone="green">Open</Tag>{closingSoon(t) && <> <Tag tone="ember">Closing soon</Tag></>}</> : t.effectiveStatus === 'awarded' ? <Tag>Awarded</Tag> : t.effectiveStatus === 'cancelled' ? <Tag>Cancelled</Tag> : <Tag>Closed</Tag>;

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
                    {t.closingDate && <><dt className="mt-2 text-xs uppercase tracking-wider text-concrete">Closing</dt><dd className="font-semibold">{fmtTime(t.closingDate)}</dd>{t.effectiveStatus === 'open' && <dd className="text-xs font-semibold text-ember"><Countdown to={t.closingDate} /></dd>}</>}
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-12"><SubscribeBox topics={['tenders']} /></div>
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
          {t.effectiveStatus === 'open' && <TenderEnquiry t={t} />}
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
            {t.effectiveStatus === 'open' && t.closingDate && <div><dt className="label">Time remaining</dt><dd className="font-display text-xl font-bold text-ember"><Countdown to={t.closingDate} /></dd></div>}
            {facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </aside>
      </div></article>
    </>
  );
}

/* ---------- email alerts ---------- */
export function SubscribeBox({ topics = ['notices', 'tenders'], heading = 'Get alerts by email' }: { topics?: ('notices' | 'tenders')[]; heading?: string }) {
  const [email, setEmail] = useState('');
  const [picked, setPicked] = useState<string[]>(topics);
  const [hp, setHp] = useState('');
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'done' | 'error'; message?: string; emailed?: boolean }>({ kind: 'idle' });
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: 'sending' });
    try {
      const r = await api<{ emailed: boolean }>('/subscribers', { method: 'POST', body: JSON.stringify({ email, topics: picked, website: hp }) });
      setState({ kind: 'done', emailed: r.emailed });
    } catch (err) { setState({ kind: 'error', message: (err as ApiError).message || 'Could not subscribe.' }); }
  }
  if (state.kind === 'done') {
    return (
      <div role="status" className="border border-ember bg-white p-6">
        <p className="font-display text-lg font-bold">Thank you.</p>
        <p className="mt-1 text-sm text-graphite/80">{state.emailed ? 'Check your inbox and click the link to confirm your subscription.' : 'We have saved your request. You will start receiving alerts once your email address is confirmed.'}</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="border border-stone bg-white p-6">
      <p className="font-display text-lg font-bold">{heading}</p>
      <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label></div>
      <fieldset className="mt-3 flex flex-wrap gap-4 text-sm">
        <legend className="sr-only">Topics</legend>
        {topics.map((t) => (
          <label key={t} className="flex items-center gap-2"><input type="checkbox" checked={picked.includes(t)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, t] : p.filter((x) => x !== t)))} />{t === 'notices' ? 'Notices' : 'Tenders'}</label>
        ))}
      </fieldset>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="sub-email">Email address</label>
        <input id="sub-email" type="email" required autoComplete="email" placeholder="you@company.com" className="field flex-1" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn-primary disabled:opacity-50" disabled={state.kind === 'sending' || !picked.length}>{state.kind === 'sending' ? 'Subscribing…' : 'Subscribe'}</button>
      </div>
      {state.kind === 'error' && <p role="alert" className="mt-2 text-sm text-red-700">{state.message}</p>}
      <p className="mt-3 text-xs text-concrete">We email only when something new is published. Every email has an unsubscribe link.</p>
    </form>
  );
}

/* ---------- bidder enquiry on a tender ---------- */
function TenderEnquiry({ t }: { t: Tender }) {
  const [v, setV] = useState({ name: '', email: '', phone: '', company: '', question: '', website: '' });
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'done' | 'error'; message?: string }>({ kind: 'idle' });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: 'sending' });
    const message = [`Tender enquiry`, `Tender: ${t.title}`, t.tenderNo && `Reference: ${t.tenderNo}`, '', v.question].filter((x) => x !== undefined && x !== false).join('\n');
    try {
      await api('/enquiries', { method: 'POST', body: JSON.stringify({ name: v.name, email: v.email, phone: v.phone, company: v.company, service: 'Tender enquiry', message, source: `tender:${t.slug}`, website: v.website }) });
      setState({ kind: 'done' });
    } catch (err) { setState({ kind: 'error', message: (err as ApiError).message || 'Could not send your question.' }); }
  }
  if (state.kind === 'done') return <div role="status" className="mt-10 border border-ember bg-white p-6"><p className="font-display text-lg font-bold">Question received.</p><p className="mt-1 text-sm text-graphite/80">Our team will reply by email.</p></div>;
  return (
    <form onSubmit={submit} className="mt-10 border border-stone bg-white p-6 sm:p-8">
      <h2 className="font-display text-xl font-bold">Ask about this tender</h2>
      <p className="mt-1 text-sm text-concrete">Questions and clarifications are sent to our procurement team.</p>
      <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} /></label></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="te-name">Name *</label><input id="te-name" required minLength={2} className="field" autoComplete="name" value={v.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="te-email">Email *</label><input id="te-email" type="email" required className="field" autoComplete="email" value={v.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="te-phone">Phone</label><input id="te-phone" className="field" autoComplete="tel" value={v.phone} onChange={set('phone')} /></div>
        <div><label className="label" htmlFor="te-co">Company</label><input id="te-co" className="field" autoComplete="organization" value={v.company} onChange={set('company')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="te-q">Your question *</label><textarea id="te-q" required minLength={10} rows={4} className="field" value={v.question} onChange={set('question')} /></div>
      </div>
      {state.kind === 'error' && <p role="alert" className="mt-3 text-sm text-red-700">{state.message}</p>}
      <button className="btn-primary mt-5 disabled:opacity-50" disabled={state.kind === 'sending'}>{state.kind === 'sending' ? 'Sending…' : 'Send question'}</button>
    </form>
  );
}
