'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppChrome } from '@/components/AppChrome';
import { ErrorPanel } from '@/components/ErrorPanel';
import { useToast } from '@/components/Toast';
import { api, ApiError, getToken } from '@/lib/api';

type Me = {
  user: { email: string; role: string };
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    preferredName: string | null;
    employeeNumber: string;
    hireDate: string | null;
    phone: string | null;
    addressLine: string | null;
    city: string | null;
    country: string | null;
    jobTitle: string | null;
    department: string | null;
    manager: { firstName: string; lastName: string; jobTitle: string | null } | null;
  } | null;
};

type Doc = {
  id: string;
  title: string;
  category: string;
  version: number;
  createdAt: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [me, setMe] = useState<Me | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [preferredName, setPreferredName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    setMe(null);
    return Promise.all([api<Me>('/me'), api<Doc[]>('/me/documents')])
      .then(([m, d]) => {
        setMe(m);
        setDocs(d);
        if (m.employee) {
          setPreferredName(m.employee.preferredName ?? '');
          setPhone(m.employee.phone ?? '');
          setCity(m.employee.city ?? '');
          setAddress(m.employee.addressLine ?? '');
        }
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.isUnauthorized) {
          router.replace('/login');
          return;
        }
        setLoadError(err instanceof ApiError ? err.message : 'Could not load your profile.');
      });
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    void load();
  }, [router, load]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api('/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          preferredName: preferredName || undefined,
          phone: phone || undefined,
          city: city || undefined,
          addressLine: address || undefined,
        }),
      });
      setMsg('Profile saved.');
      toast({ kind: 'success', title: 'Saved', message: 'Your profile changes were updated.' });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Save failed.';
      setMsg(message);
      toast({ kind: 'danger', title: 'Save failed', message });
    }
  }

  if (loadError) {
    return (
      <AppChrome>
        <ErrorPanel title="Profile unavailable" message={loadError} onRetry={() => void load()} />
      </AppChrome>
    );
  }

  if (!me) {
    return (
      <AppChrome>
        <p className="muted">Loading profile…</p>
      </AppChrome>
    );
  }

  return (
    <AppChrome>
      <div className="kicker">201 File · Employee master</div>
      <h1 className="h1" style={{ marginTop: '0.6rem' }}>
        Digital 201 file
      </h1>
      <p className="subtle" style={{ marginTop: '0.55rem' }}>
        Editable fields sync to MDM-backed employee master (tenant-scoped).
      </p>

      <div className="grid grid-2" style={{ marginTop: '1rem' }}>
        <form className="card" onSubmit={onSave} style={{ display: 'grid', gap: '0.75rem' }}>
          <div className="card-header">
            <strong>Profile</strong>
            <span className="badge">{me.employee?.employeeNumber ?? '—'}</span>
          </div>
          <span className="subtle" style={{ fontSize: '0.9rem' }}>
            {me.user.email}
          </span>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span className="muted">Preferred name</span>
            <input value={preferredName} onChange={(ev) => setPreferredName(ev.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span className="muted">Phone</span>
            <input value={phone} onChange={(ev) => setPhone(ev.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span className="muted">Address</span>
            <input value={address} onChange={(ev) => setAddress(ev.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>
            <span className="muted">City</span>
            <input value={city} onChange={(ev) => setCity(ev.target.value)} />
          </label>
          {msg ? <span className="subtle">{msg}</span> : null}
          <button className="btn" type="submit">
            Save changes
          </button>
        </form>

        <div className="card">
          <div className="card-header">
            <strong>Employment timeline</strong>
            <span className="badge">Read-only</span>
          </div>
          {me.employee ? (
            <ul className="subtle" style={{ paddingLeft: '1.1rem', lineHeight: 1.6, margin: 0 }}>
              <li>
                Hired:{' '}
                {me.employee.hireDate
                  ? new Date(me.employee.hireDate).toLocaleDateString()
                  : '—'}
              </li>
              <li>
                Reports to:{' '}
                {me.employee.manager
                  ? `${me.employee.manager.firstName} ${me.employee.manager.lastName}`
                  : '—'}
              </li>
              <li>Country: {me.employee.country ?? '—'}</li>
            </ul>
          ) : (
            <p className="subtle">No employee link.</p>
          )}
          <div className="card-header" style={{ marginTop: '1rem' }}>
            <strong>Documents</strong>
            <span className="badge">{docs.length}</span>
          </div>
          <ul className="subtle" style={{ paddingLeft: '1.1rem', margin: 0 }}>
            {docs.map((d) => (
              <li key={d.id}>
                {d.title} (v{d.version}) — {d.category}
              </li>
            ))}
            {!docs.length ? <li>No documents yet (S3 keys stored in DB).</li> : null}
          </ul>
        </div>
      </div>
    </AppChrome>
  );
}
