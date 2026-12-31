import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, post } from '../lib/adminApi';
import { useAuth } from '../lib/auth';
import { useToast } from './ui';

/** "Approve" button for items an editor sent for review. Shown to administrators only. */
export function ApproveButton({ item, endpoint }: { item: any; endpoint: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const m = useMutation({
    mutationFn: () => post(`/admin/${endpoint}/${item._id}/approve`),
    onSuccess: () => { toast('Approved and published.'); qc.invalidateQueries({ queryKey: ['res', endpoint] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); },
    onError: (e: any) => toast(e.message, 'err'),
  });
  if (item.publishState !== 'in_review' || (user?.role !== 'admin' && user?.role !== 'super_admin')) return null;
  return <button className="font-semibold text-green-700 disabled:opacity-50" disabled={m.isPending} onClick={() => m.mutate()}>Approve</button>;
}

/** Shows whether email is switched on and lets an admin send the pending confirmation emails. */
export function MailStatus() {
  const qc = useQueryClient();
  const toast = useToast();
  const s = useQuery({ queryKey: ['mail-status'], queryFn: () => adminApi<{ enabled: boolean; siteUrl: boolean; pendingConfirm: number; confirmed: number; pendingAlerts: number }>('/admin/mail-status') });
  const send = useMutation({
    mutationFn: () => post<{ sent: number; failed: number }>('/admin/subscribers/send-confirmations'),
    onSuccess: (r) => { toast(`Sent ${r.sent} confirmation email(s)${r.failed ? `, ${r.failed} failed` : ''}.`); qc.invalidateQueries({ queryKey: ['mail-status'] }); },
    onError: (e: any) => toast(e.message, 'err'),
  });
  const d = s.data;
  if (!d) return null;
  const ready = d.enabled && d.siteUrl;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className={`px-2.5 py-1 text-xs font-semibold ${ready ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900'}`}>
        {ready ? 'Email is on' : 'Email is off: set SMTP_HOST, SMTP_FROM and SITE_URL'}
      </span>
      <span className="text-concrete">{d.confirmed} confirmed · {d.pendingConfirm} awaiting confirmation · {d.pendingAlerts} alert(s) waiting</span>
      {ready && d.pendingConfirm > 0 && <button className="btn-dark !py-2" disabled={send.isPending} onClick={() => send.mutate()}>{send.isPending ? 'Sending…' : 'Send pending confirmations'}</button>}
    </div>
  );
}
