import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  Building2,
  ClipboardList,
  Compass,
  FileCode2,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Menu,
  MapPin,
  MessageSquareQuote,
  Navigation,
  Settings,
  Users,
  X,
} from 'lucide-react';

const navGroups = [
  {
    heading: 'Operations',
    items: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/listings', label: 'Listings', icon: Building2, end: false },
      { to: '/admin/reviews', label: 'Flat Reviews', icon: MessageSquareQuote, end: false },
      { to: '/admin/users', label: 'Users & Roles', icon: Users, end: false },
      { to: '/admin/enquiries', label: 'Enquiries & Notes', icon: Mail, end: false },
    ],
  },
  {
    heading: 'Locations',
    items: [
      { to: '/admin/cities', label: 'Cities', icon: Compass, end: false },
      { to: '/admin/areas', label: 'Localities / Areas', icon: MapPin, end: false },
    ],
  },
  {
    heading: 'Content & Brand',
    items: [
      { to: '/admin/homepage', label: 'Homepage Sections', icon: LayoutTemplate, end: false },
      { to: '/admin/pages', label: 'CMS Pages', icon: FileCode2, end: false },
      { to: '/admin/navigation', label: 'Navigation Menus', icon: Navigation, end: false },
      { to: '/admin/media', label: 'Media Library', icon: ImageIcon, end: false },
      { to: '/admin/settings', label: 'Brand & Settings', icon: Settings, end: false },
    ],
  },
  {
    heading: 'Forms & Governance',
    items: [
      { to: '/admin/forms', label: 'Forms Catalog', icon: FileText, end: false },
      { to: '/admin/submissions', label: 'Submissions', icon: ClipboardList, end: false },
      { to: '/admin/activity', label: 'Activity Log', icon: Activity, end: false },
    ],
  },
];

export function AdminLayout({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Navigation Rail */}
        <aside aria-label="Admin navigation" className="lg:col-span-3 lg:sticky lg:top-24">
          <button
            type="button"
            className="admin-menu-toggle"
            aria-controls="admin-nav-panel"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            <span>{menuOpen ? 'Close menu' : 'Admin menu'}</span>
          </button>
          <div
            id="admin-nav-panel"
            className={`admin-nav-panel bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-3 space-y-4${menuOpen ? ' is-open' : ''}`}
          >
            {navGroups.map((group) => (
              <div key={group.heading}>
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  {group.heading}
                </p>
                <nav className="flex lg:flex-col gap-1 overflow-x-auto">
                  {group.items.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-sm font-medium whitespace-nowrap transition-colors ${
                          isActive
                            ? 'bg-[var(--ink)] text-[var(--paper)]'
                            : 'text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--paper)]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </nav>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Admin Content */}
        <div className="lg:col-span-9 min-w-0 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--stone)]">
            <div>
              <h1 className="font-display text-3xl font-medium text-[var(--ink)]">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>}
            </div>
            {action}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
