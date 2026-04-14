'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppChrome } from '@/components/AppChrome';
import { useToast } from '@/components/Toast';
import { api, getToken } from '@/lib/api';

type Pending = {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  submittedAt: string;
  reason: string | null;
  employee: { id: string; firstName: string; lastName: string; employeeNumber: string };
};

export default function LeaveApprovalsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState<Pending[]>([]);
  const [note, setNote] = useState<string | null>(null);

  async function load() {
    const data = await api<Pending[]>('/leave/team/pending');
    setItems(data);
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    load().catch(() => setItems([]));
  }, [router]);

  async function decide(id: string, action: 'approve' | 'deny') {
    setNote(null);
    const decisionReason = window.prompt('Optional note for the employee (leave blank for none):') || undefined;
    try {
      await api(`/leave/requests/${id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ decisionReason }),
      });
      await load();
      setNote(`Request ${action}d.`);
      toast({
        kind: action === 'approve' ? 'success' : 'warning',
        title: action === 'approve' ? 'Approved' : 'Denied',
        message: decisionReason ? `Note: ${decisionReason}` : undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Action failed';
      setNote(msg);
      toast({ kind: 'danger', title: 'Action failed', message: msg });
    }
  }

  return (
    <AppChrome>
      <div className="kicker">Approvals · Manager queue</div>
      <h1 className="h1" style={{ marginTop: '0.6rem' }}>
        Approvals
      </h1>
      <p className="subtle" style={{ marginTop: '0.55rem' }}>
        Managers see direct reports; HR/Tenant admins see all pending (tenant-scoped).
      </p>
      {note ? <p className="subtle">{note}</p> : null}
      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-header">
          <strong>Pending leave requests</strong>
          <span className="badge">{items.length}</span>
        </div>
        <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
          {items.map((r) => (
            <li key={r.id} className="muted" style={{ marginBottom: '0.65rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                {r.employee.firstName} {r.employee.lastName} ({r.employee.employeeNumber})
              </div>
              <div>
                {r.type} · {new Date(r.startDate).toLocaleDateString()} →{' '}
                {new Date(r.endDate).toLocaleDateString()}
              </div>
              {r.reason ? <div>Reason: {r.reason}</div> : null}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn" onClick={() => decide(r.id, 'approve')}>
                  Approve
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => decide(r.id, 'deny')}>
                  Deny
                </button>
              </div>
            </li>
          ))}
          {!items.length ? <li className="muted">No pending requests.</li> : null}
        </ul>
      </div>
    </AppChrome>
  );
}

