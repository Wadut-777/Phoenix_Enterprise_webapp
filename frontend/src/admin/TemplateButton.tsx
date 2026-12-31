import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminApi, post } from '../lib/adminApi';
import { Modal, useToast } from './ui';

/** "New from template": pick a starter layout, name it, and land in the visual editor. */
export function TemplateButton() {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  const list = useQuery({ queryKey: ['page-templates'], enabled: open, queryFn: () => adminApi<{ items: { key: string; label: string; description: string }[] }>('/admin/page-templates') });

  async function create() {
    setBusy(true);
    try {
      const page = await post<{ slug: string }>('/admin/pages/from-template', { template: key, title });
      nav(`/${page.slug}?edit=1`);
    } catch (e: any) { toast(e.message, 'err'); setBusy(false); }
  }

  return (
    <>
      <button className="btn-dark !py-2.5" onClick={() => setOpen(true)}>New from template</button>
      {open && (
        <Modal title="New page from a template" onClose={() => setOpen(false)} size="max-w-2xl">
          {list.isLoading ? <p className="text-sm text-concrete">Loading…</p> : (
            <div className="grid gap-3 sm:grid-cols-2">
              {list.data?.items.map((t) => (
                <button key={t.key} type="button" aria-pressed={key === t.key} onClick={() => { setKey(t.key); if (!title) setTitle(t.label); }}
                  className={`border p-4 text-left ${key === t.key ? 'border-ember bg-paper' : 'border-stone hover:border-ember'}`}>
                  <p className="font-display font-bold">{t.label}</p>
                  <p className="mt-1 text-sm text-concrete">{t.description}</p>
                </button>
              ))}
            </div>
          )}
          <label className="label mt-6" htmlFor="tpl-title">Page title</label>
          <input id="tpl-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
          <p className="mt-2 text-xs text-concrete">The page starts as a draft with placeholder wording. Edit it visually, then publish.</p>
          <button className="btn-primary mt-5 w-full disabled:opacity-50" disabled={!key || !title.trim() || busy} onClick={create}>{busy ? 'Creating…' : 'Create and edit'}</button>
        </Modal>
      )}
    </>
  );
}
