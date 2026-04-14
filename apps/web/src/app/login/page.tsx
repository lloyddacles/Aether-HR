'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, 
  ArrowRight, 
  Key, 
  Mail, 
  Globe, 
  AlertCircle 
} from 'lucide-react';
import { api, ApiError, API_BASE, setToken } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('jamie@acme.demo');
  const [password, setPassword] = useState('ChangeMe!123');
  const [tenantSlug, setTenantSlugValue] = useState('acme-demo');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api<{ accessToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          tenantSlug: tenantSlug || undefined,
        }),
      });
      setToken(res.accessToken);
      router.push('/dashboard');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Login failed',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="layout" style={{ gridTemplateColumns: '1fr', maxWidth: 1000, minHeight: '100vh', alignItems: 'center' }}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="glass" 
        style={{ padding: '2rem', borderRadius: 28 }}
      >
        <div className="grid grid-2" style={{ gap: '3rem', alignItems: 'center' }}>
          <div style={{ paddingRight: '1rem' }}>
            <div className="brand" style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>
              <div className="brand-mark" />
              <span>AETHER HR</span>
            </div>
            <h1 className="h1" style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
              Experience the future of HR.
            </h1>
            <p className="subtle" style={{ fontSize: '1.1rem', maxWidth: '42ch' }}>
              Unified employee hub for attendance, leave, and digital records. Built for security, designed for speed.
            </p>
            
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card" 
              style={{ marginTop: '2.5rem', borderLeft: '4px solid var(--accent)' }}
            >
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Shield size={18} className="text-accent" />
                  <strong>Demo Accounts</strong>
                </div>
              </div>
              <div className="subtle" style={{ fontSize: '0.85rem' }}>
                <p style={{ margin: '0 0 0.5rem' }}>Employee: <code>jamie@acme.demo</code></p>
                <p style={{ margin: 0 }}>Password: <code>ChangeMe!123</code></p>
              </div>
            </motion.div>
          </div>

          <form className="card" onSubmit={onSubmit} style={{ display: 'grid', gap: '1.25rem', padding: '2rem' }}>
            <div style={{ marginBottom: '0.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0 }}>Workspace Login</h2>
              <p className="subtle" style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>Secure multi-tenant authentication</p>
            </div>

            <label style={{ display: 'grid', gap: '0.5rem' }}>
              <div className="subtle" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                <Mail size={14} /> Email
              </div>
              <input value={email} onChange={(ev) => setEmail(ev.target.value)} autoComplete="email" placeholder="email@company.com" />
            </label>

            <label style={{ display: 'grid', gap: '0.5rem' }}>
              <div className="subtle" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                <Key size={14} /> Password
              </div>
              <input
                type="password"
                value={password}
                onChange={(ev) => setPassword(ev.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </label>

            <label style={{ display: 'grid', gap: '0.5rem' }}>
              <div className="subtle" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                <Globe size={14} /> Tenant Slug
              </div>
              <input
                value={tenantSlug}
                onChange={(ev) => setTenantSlugValue(ev.target.value)}
                placeholder="acme-demo"
              />
            </label>

            {error && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                style={{ 
                  color: 'var(--danger)', fontSize: '0.85rem', display: 'flex', 
                  gap: '0.5rem', alignItems: 'center', padding: '0.75rem', 
                  background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' 
                }}
              >
                <AlertCircle size={14} /> {error}
              </motion.div>
            )}

            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: '0.5rem' }}>
              {loading ? 'Authenticating...' : 'Sign In'} <ArrowRight size={18} />
            </button>
            
            <p className="subtle" style={{ fontSize: '0.75rem', textAlign: 'center', marginTop: '0.5rem' }}>
              Connecting to {API_BASE}
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
