'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Clock, 
  Megaphone, 
  ChevronRight,
  TrendingUp,
  Activity
} from 'lucide-react';
import { AppChrome } from '@/components/AppChrome';
import { ErrorPanel } from '@/components/ErrorPanel';
import { api, ApiError, getToken } from '@/lib/api';

type Dashboard = {
  employee: { id: string; name: string; department: string | null; jobTitle: string | null };
  attendance: { status: string; todayEvents: { type: string; occurredAt: string }[] };
  announcements: { id: string; title: string; body: string; priority: string }[];
  insights: string[];
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
  },
};

function DashboardSkeleton() {
  return (
    <div style={{ display: 'grid', gap: '1rem', maxWidth: '42rem' }}>
      <div className="loading-line" style={{ width: '40%' }} />
      <div className="loading-line" style={{ width: '70%', height: '2.5rem' }} />
      <div className="loading-line" style={{ width: '50%' }} />
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    return api<Dashboard>('/me/dashboard')
      .then(setData)
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.isUnauthorized) {
          router.replace('/login');
          return;
        }
        const msg =
          err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Could not load the dashboard.';
        setError(msg);
      });
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    load();
  }, [router, load]);

  if (error) {
    return (
      <AppChrome>
        <ErrorPanel
          title="Dashboard unavailable"
          message={error}
          onRetry={() => { void load(); }}
        />
      </AppChrome>
    );
  }

  if (!data) {
    return (
      <AppChrome>
        <DashboardSkeleton />
      </AppChrome>
    );
  }

  const att = data.attendance.status;
  const attLabel = att === 'in' ? 'Clocked in' : att === 'out' ? 'Clocked out' : 'No punches';

  return (
    <AppChrome>
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ display: 'grid', gap: '1.5rem' }}
      >
        <motion.div variants={itemVariants}>
          <div className="badge" style={{ gap: '0.4rem', marginBottom: '0.5rem' }}>
            <Activity size={12} />
            Home · Personalized View
          </div>
          <h1 className="h1">
            Welcome back, {data.employee.name.split(' ')[0]}
          </h1>
          <p className="subtle" style={{ marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {data.employee.jobTitle}
            {data.employee.department && <span className="muted">· {data.employee.department}</span>}
          </p>
        </motion.div>

        <div className="grid grid-2">
          <motion.div variants={itemVariants} className="card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Clock size={18} className="text-accent" />
                <strong>Attendance</strong>
              </div>
              <span className={`badge ${att === 'in' ? 'badge-ok' : 'badge-warn'}`}>{attLabel}</span>
            </div>
            <p className="subtle" style={{ margin: 0 }}>
              {data.attendance.todayEvents.length} events logged today. Geo-fenced clock events active.
            </p>
            <div style={{ marginTop: '1.25rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
               <button className="btn btn-ghost" style={{ width: '100%', fontSize: '0.8rem' }}>
                 View Timeline <ChevronRight size={14} />
               </button>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="card" style={{ borderLeft: '2px solid var(--accent)' }}>
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <TrendingUp size={18} className="text-accent-3" />
                <strong>Smart Insights</strong>
              </div>
              <span className="badge">AI Engine</span>
            </div>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '0.75rem' }}>
              {data.insights.map((t, i) => (
                <li key={i} className="subtle" style={{ display: 'flex', gap: '0.6rem' }}>
                  <Sparkles size={14} style={{ flexShrink: 0, marginTop: '0.2rem' }} className="text-accent" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        <motion.div variants={itemVariants} className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Megaphone size={18} className="text-accent-2" />
              <strong>Internal Announcements</strong>
            </div>
          </div>
          <div style={{ display: 'grid', gap: '1rem', marginTop: '0.5rem' }}>
            {data.announcements.map((a) => (
              <div
                key={a.id}
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: '1rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600 }}>{a.title}</span>
                  {a.priority === 'high' && <span className="badge badge-danger">Urgent</span>}
                </div>
                <p className="subtle" style={{ margin: '0.5rem 0 0', fontSize: '0.88rem' }}>
                  {a.body}
                </p>
              </div>
            ))}
            {!data.announcements.length && (
              <p className="subtle" style={{ margin: 0 }}>No active announcements.</p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AppChrome>
  );
}
