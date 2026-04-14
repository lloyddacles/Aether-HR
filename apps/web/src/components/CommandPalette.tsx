'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type Item = {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
};

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState('');

  const items = useMemo<Item[]>(
    () => [
      { id: 'home', title: 'Home', subtitle: 'Personal dashboard', href: '/dashboard' },
      { id: 'profile', title: '201 File', subtitle: 'Profile + documents', href: '/profile' },
      { id: 'attendance', title: 'Attendance', subtitle: 'Clock in/out', href: '/attendance' },
      { id: 'leave', title: 'Leave', subtitle: 'Request + history', href: '/leave' },
      { id: 'approvals', title: 'Approvals', subtitle: 'Manager queue', href: '/leave/approvals' },
    ],
    [],
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((it) => {
      const hay = `${it.title} ${it.subtitle ?? ''}`.toLowerCase();
      return hay.includes(s);
    });
  }, [items, q]);

  if (!open) return null;

  function go(href: string) {
    onClose();
    if (href !== pathname) router.push(href);
  }

  return (
    <div className="cmdk-backdrop" onMouseDown={onClose}>
      <div className="cmdk" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cmdk-head">
          <div className="kicker">Search</div>
          <span className="badge">Esc</span>
        </div>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Go to… (try “leave”, “201”, “attendance”)"
        />
        <div className="cmdk-list" role="listbox" aria-label="Commands">
          {filtered.map((it) => (
            <button
              key={it.id}
              type="button"
              className="cmdk-item"
              onClick={() => go(it.href)}
            >
              <span style={{ display: 'grid', gap: '0.2rem', textAlign: 'left' }}>
                <span style={{ fontWeight: 750, letterSpacing: '-0.01em' }}>{it.title}</span>
                {it.subtitle ? <span className="muted">{it.subtitle}</span> : null}
              </span>
              <Link href={it.href} className="badge" onClick={(e) => e.preventDefault()}>
                ↵
              </Link>
            </button>
          ))}
          {!filtered.length ? <div className="muted">No matches.</div> : null}
        </div>
      </div>
    </div>
  );
}

