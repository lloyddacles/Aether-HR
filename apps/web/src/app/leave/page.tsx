'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppChrome } from '@/components/AppChrome';
import { useToast } from '@/components/Toast';
import { api, getToken } from '@/lib/api';

type Leave = {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  status: string;
  submittedAt: string;
  reason: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
};

export default function LeavePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState<Leave[]>([]);
  const [type, setType] = useState('Vacation leave');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [note, setNote] = useState<string | null>(null);

  async function load() {
    const data = await api<Leave[]>('/leave/requests');
    setItems(data);
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    load().catch(() => setItems([]));
  }, [router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setNote(null);
    try {
      await api('/leave/requests', {
        method: 'POST',
        body: JSON.stringify({
          type,
          startDate,
          endDate,
          reason: reason || undefined,
        }),
      });
      setReason('');
      await load();
      setNote('Leave request submitted.');
      toast({ kind: 'success', title: 'Leave submitted', message: 'Your manager/HR can approve it from Approvals.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Submit failed';
      setNote(msg);
      toast({ kind: 'danger', title: 'Submit failed', message: msg });
    }
  }

  return (
    <AppChrome>
      <div className="kicker">Leave · Self-service</div>
      <h1 className="h1" style={{ marginTop: '0.6rem' }}>
        Leave
      </h1>
      <p className="subtle" style={{ marginTop: '0.55rem' }}>
        Submit a request and track approvals in real time.
      </p>

      <form
        className="card"
        onSubmit={submit}
        style={{ marginTop: '1rem', display: 'grid', gap: '0.75rem' }}
      >
        <div className="card-header">
          <strong>New request</strong>
          <span className="badge">Workflow</span>
        </div>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span className="muted">Type</span>
          <input value={type} onChange={(ev) => setType(ev.target.value)} />
        </label>
        <div className="grid grid-2">
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span className="muted">Start date</span>
            <input type="date" value={startDate} onChange={(ev) => setStartDate(ev.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span className="muted">End date</span>
            <input type="date" value={endDate} onChange={(ev) => setEndDate(ev.target.value)} />
          </label>
        </div>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span className="muted">Reason (optional)</span>
          <input value={reason} onChange={(ev) => setReason(ev.target.value)} placeholder="Add a short note…" />
        </label>
        <button type="submit" className="btn">
          Submit
        </button>
        {note ? <span className="subtle">{note}</span> : null}
      </form>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-header">
          <strong>My requests</strong>
          <span className="badge">{items.length}</span>
        </div>
        <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
          {items.map((r) => (
            <li key={r.id} className="muted" style={{ marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{r.type}</span>
                <span
                  className={`badge ${
                    r.status === 'approved'
                      ? 'badge-ok'
                      : r.status === 'denied'
                        ? 'badge-danger'
                        : ''
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <div>
                {new Date(r.startDate).toLocaleDateString()} → {new Date(r.endDate).toLocaleDateString()}
              </div>
              {r.reason ? <div>Reason: {r.reason}</div> : null}
              {r.decidedAt ? (
                <div>
                  Decision: {new Date(r.decidedAt).toLocaleString()}
                  {r.decisionReason ? ` · ${r.decisionReason}` : ''}
                </div>
              ) : null}
            </li>
          ))}
          {!items.length ? <li className="muted">No leave requests yet.</li> : null}
        </ul>
      </div>
    </AppChrome>
  );
}

