'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, 
  User, 
  Clock, 
  Calendar, 
  CheckSquare, 
  LogOut, 
  Search, 
  Menu,
  Wifi,
  WifiOff,
  Zap
} from 'lucide-react';
import { clearToken, getTenantSlug } from '@/lib/api';
import { applyTenantAccents } from '@/lib/tenant-theme';
import { CommandPalette } from './CommandPalette';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: Home, badge: 'AI' },
  { href: '/profile', label: '201 File', icon: User, badge: 'MDM' },
  { href: '/attendance', label: 'Attendance', icon: Clock, badge: 'TIME' },
  { href: '/leave', label: 'Leave', icon: Calendar, badge: 'WF' },
  { href: '/leave/approvals', label: 'Approvals', icon: CheckSquare, badge: 'MGR' },
];

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [online, setOnline] = useState(true);
  const [cmdk, setCmdk] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    const sync = () => setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  useEffect(() => {
    applyTenantAccents(getTenantSlug());
  }, []);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1024) setNavOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (navOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = 'unset'; };
    }
  }, [navOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdk(true);
      }
      if (e.key === 'Escape') {
        setCmdk(false);
        setNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function logout() {
    clearToken();
    window.location.href = '/login';
  }

  return (
    <div className="app-shell">
      <AnimatePresence>
        {navOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="sidebar-backdrop"
              style={{ 
                position: 'fixed', inset: 0, z-index: 40, 
                background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)'
              }}
              onClick={() => setNavOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="glass sidebar"
              style={{ position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 50, width: '280px' }}
            >
              <SidebarContent pathname={pathname} logout={logout} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="layout">
        <aside className="glass sidebar desktop-only">
          <SidebarContent pathname={pathname} logout={logout} />
        </aside>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="content"
        >
          <CommandPalette open={cmdk} onClose={() => setCmdk(false)} />
          
          <AnimatePresence>
            {!online && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="offline-banner"
              >
                <WifiOff size={16} /> Low connectivity: actions are queued locally.
              </motion.div>
            )}
          </AnimatePresence>

          <header className="topbar glass">
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                type="button"
                className="sidebar-toggle"
                onClick={() => setNavOpen(true)}
              >
                <Menu size={20} />
              </button>
              <button type="button" className="kicker" onClick={() => setCmdk(true)}>
                <Search size={14} /> <span>Cmd+K Search</span>
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }} className="badge">
                <Zap size={12} className="text-accent" />
                <span>Tenant Secure</span>
              </div>
              <div className={`badge ${online ? 'badge-ok' : 'badge-warn'}`}>
                {online ? <Wifi size={12} /> : <WifiOff size={12} />}
                <span>{online ? 'Live' : 'Offline'}</span>
              </div>
            </div>
          </header>

          <main className="page">
            {children}
          </main>
        </motion.div>
      </div>

      <style jsx global>{`
        @media (min-width: 1025px) {
          .desktop-only { display: flex !important; }
          .sidebar-toggle { display: none !important; }
        }
        @media (max-width: 1024px) {
          .desktop-only { display: none !important; }
          .sidebar-toggle { display: flex !important; }
        }
      `}</style>
    </div>
  );
}

function SidebarContent({ pathname, logout }: { pathname: string; logout: () => void }) {
  return (
    <>
      <div className="brand">
        <div className="brand-mark" />
        <span>AETHER HR</span>
      </div>
      
      <div className="kicker" style={{ marginTop: '0.5rem' }}>
        Aurora v2 · Enterprise
      </div>

      <nav className="nav" style={{ marginTop: '1.5rem' }}>
        {NAV_ITEMS.map((item) => {
          const Active = pathname === item.href;
          return (
            <Link 
              key={item.href}
              href={item.href}
              className={Active ? 'active' : ''}
              style={{ position: 'relative' }}
            >
              <item.icon size={18} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge && <span className="badge" style={{ fontSize: '0.6rem' }}>{item.badge}</span>}
              {Active && (
                <motion.div 
                  layoutId="active-nav"
                  className="nav-indicator"
                  style={{ 
                    position: 'absolute', left: 0, width: '3px', top: '20%', bottom: '20%', 
                    background: 'var(--accent)', borderRadius: '0 4px 4px 0'
                  }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div style={{ marginTop: 'auto', paddingTop: '2rem' }}>
        <button type="button" className="btn btn-ghost" onClick={logout} style={{ width: '100%', justifyContent: 'flex-start' }}>
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
    </>
  );
}
