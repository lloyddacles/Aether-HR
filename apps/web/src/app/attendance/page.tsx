'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppChrome } from '@/components/AppChrome';
import { useToast } from '@/components/Toast';
import { api, getToken } from '@/lib/api';

type Ev = {
  id: string;
  type: 'CLOCK_IN' | 'CLOCK_OUT';
  occurredAt: string;
  source: string;
};

export default function AttendancePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [events, setEvents] = useState<Ev[]>([]);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(() => {
    return api<Ev[]>('/attendance/today').then(setEvents).catch(() => setEvents([]));
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    load();
  }, [router, load]);

  async function punch(type: 'CLOCK_IN' | 'CLOCK_OUT') {
    setNote(null);
    const clientId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `cli-${Date.now()}`;
    try {
      await api('/attendance/clock', {
        method: 'POST',
        body: JSON.stringify({
          type,
          source: typeof navigator !== 'undefined' && navigator.onLine ? 'WEB' : 'OFFLINE_SYNC',
          clientId,
        }),
      });
      await load();
      toast({
        kind: 'success',
        title: type === 'CLOCK_IN' ? 'Clocked in' : 'Clocked out',
        message: typeof navigator !== 'undefined' && navigator.onLine ? undefined : 'Queued for sync (offline mode).',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Clock failed';
      setNote(msg);
      toast({ kind: 'danger', title: 'Clock failed', message: msg });
    }
  }

  return (
    <AppChrome>
      <div className="kicker">Attendance · Time</div>
      <h1 className="h1" style={{ marginTop: '0.6rem' }}>
        Time & attendance
      </h1>
      <p className="subtle" style={{ marginTop: '0.55rem' }}>
        GPS / geofence and biometric sources share the same event model; offline punches include{' '}
        <code style={{ color: 'var(--muted)' }}>clientId</code> for idempotent sync.
      </p>
      <div
        className="card"
        style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}
      >
        <div className="card-header" style={{ width: '100%', marginBottom: 0 }}>
          <strong>Clock</strong>
          <span className="badge">Offline-ready</span>
        </div>
        <button type="button" className="btn" onClick={() => punch('CLOCK_IN')}>
          Clock in
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => punch('CLOCK_OUT')}>
          Clock out
        </button>
      </div>
      {note ? <p style={{ color: 'rgba(255,107,139,0.95)' }}>{note}</p> : null}
      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-header">
          <strong>Today</strong>
          <span className="badge">{events.length}</span>
        </div>
        <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
          {events.map((e) => (
            <li key={e.id} className="muted" style={{ marginBottom: '0.35rem' }}>
              {e.type.replace('_', ' ')} · {new Date(e.occurredAt).toLocaleString()} · {e.source}
            </li>
          ))}
          {!events.length ? <li className="muted">No punches yet.</li> : null}
        </ul>
      </div>
    </AppChrome>
  );
}
