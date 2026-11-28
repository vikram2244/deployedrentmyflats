import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  Eye,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Scale,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { sanitizeSafeUrl } from '../../utils/listingLogic';
import { BrandLogo } from '../brand/BrandLogo';
import { Button } from '../ui/Button';

export function Header() {
  const { user, profile, isAdmin, isOwnerOrAdmin, savedIds, signOut } = useAuth();
  const { compareItems } = useCompare();
  const { settings, previewActive, clearPreview } = useSiteConfig();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navLinks = useMemo(() => {
    return [...settings.navigation.headerLinks]
      .filter((item) => {
        if (!item.enabled) return false;
        const url = item.to.toLowerCase();
        if (url.includes('type=sale') && !settings.features.salesEnabled) return false;
        if (url.includes('type=rent') && !settings.features.rentalsEnabled) return false;
        if (url === '/forms' && !settings.features.formsEnabled) return false;
        if (url === '/services' && !settings.features.servicesPageEnabled) return false;
        return Boolean(sanitizeSafeUrl(item.to));
      })
      .sort((a, b) => a.order - b.order);
  }, [settings]);

  const handleSignOut = async () => {
    await signOut();
    showToast('You have been signed out.', 'info');
    navigate('/');
  };

  return (
    <>
      {/* Admin Live Preview Banner */}
      {previewActive && (
        <div className="no-print bg-[var(--copper)] text-white text-xs py-2 px-4 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Live Admin Preview Mode — showing unpublished draft changes locally.
          </span>
          <button
            type="button"
            onClick={clearPreview}
            className="underline font-semibold hover:opacity-90 cursor-pointer"
          >
            Exit preview
          </button>
        </div>
      )}

      {/* Optional Admin Announcement Bar */}
      {settings.announcement && (
        <div className="no-print bg-[var(--ink)] text-[var(--paper)] text-xs py-2 px-4 text-center">
          {settings.announcement}
        </div>
      )}

      <header className="no-print sticky top-0 z-40 h-16 lg:h-[72px] bg-[var(--paper-elevated)]/95 backdrop-blur-md border-b border-[var(--stone)]">
        <div className="max-w-[1280px] h-full mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3 lg:gap-8">
          {/* Canonical Active Brand */}
          <Link to="/" className="shrink-0 min-w-0" aria-label={`${settings.siteName} home`}>
            <BrandLogo size="sm" />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            {navLinks.map((item) => {
              const target = sanitizeSafeUrl(item.to) || '/';
              const isExternal = target.startsWith('http');
              if (isExternal) {
                return (
                  <a
                    key={item.id}
                    href={target}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors whitespace-nowrap"
                  >
                    {item.label}
                  </a>
                );
              }
              return (
                <NavLink
                  key={item.id}
                  to={target}
                  className={({ isActive }) => {
                    const currentFull = location.pathname + location.search;
                    const active = target.includes('?') ? currentFull === target : isActive;
                    return `text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'text-[var(--accent)] font-semibold'
                        : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                    }`;
                  }}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Action Group */}
          <div className="flex items-center gap-2">
            {settings.features.comparisonEnabled && compareItems.length > 0 && (
              <Link
                to="/compare"
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-[4px] border border-[var(--stone)] hover:border-[var(--ink)] text-xs font-semibold text-[var(--ink)] transition-colors"
                aria-label={`Compare ${compareItems.length} flats`}
              >
                <Scale className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Compare ({compareItems.length})</span>
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--stone)]/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
              )}
            </button>

            <Link
              to={user ? '/my-listings/new' : '/register?role=owner'}
              className="hidden md:inline-flex"
            >
              <Button variant="secondary" size="sm">
                <Plus className="w-4 h-4" aria-hidden="true" />
                List your flat
              </Button>
            </Link>

            {user ? (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((o) => !o)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 h-10 px-3 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] hover:border-[var(--ink)] text-sm font-medium text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-[3px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold">
                    {(profile?.displayName || user.email || 'M').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {profile?.displayName || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-[4px] border border-[var(--stone)] bg-[var(--paper-elevated)] shadow-lg py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2 border-b border-[var(--stone)]">
                      <p className="text-sm font-semibold text-[var(--ink)] truncate">
                        {profile?.displayName || 'Member'}
                      </p>
                      <p className="text-xs text-[var(--muted)] truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--ink)] hover:bg-[var(--stone)]/40"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
                      Dashboard
                    </Link>
                    <Link
                      to="/saved"
                      role="menuitem"
                      className="flex items-center justify-between px-3.5 py-2.5 text-sm text-[var(--ink)] hover:bg-[var(--stone)]/40"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Heart className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
                        Saved Flats
                      </span>
                      {savedIds.size > 0 && (
                        <span className="text-xs font-semibold tabular-nums text-[var(--accent)]">
                          {savedIds.size}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/enquiries"
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--ink)] hover:bg-[var(--stone)]/40"
                    >
                      <Building2 className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
                      My Enquiries
                    </Link>
                    <Link
                      to="/profile"
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--ink)] hover:bg-[var(--stone)]/40"
                    >
                      <UserIcon className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
                      Profile Settings
                    </Link>
                    {isOwnerOrAdmin && (
                      <Link
                        to="/my-listings"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--ink)] hover:bg-[var(--stone)]/40"
                      >
                        <Plus className="w-4 h-4 text-[var(--muted)]" aria-hidden="true" />
                        My Listings
                      </Link>
                    )}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
                      >
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        Admin Console
                      </Link>
                    )}
                    <div className="my-1 border-t border-[var(--stone)]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--danger)] hover:bg-[var(--danger-soft)]/60 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="hidden sm:inline-flex">
                <Button variant="primary" size="sm">
                  Sign in
                </Button>
              </Link>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-[4px] text-[var(--ink)] hover:bg-[var(--stone)]/40 cursor-pointer"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden bg-[#0E1B2A]/60 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="w-full max-w-xs ml-auto h-full bg-[var(--paper-elevated)] border-l border-[var(--stone)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-[72px] px-5 border-b border-[var(--stone)] flex items-center justify-between">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="w-11 h-11 inline-flex items-center justify-center rounded-[4px] text-[var(--ink)]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-5 flex flex-col gap-1">
              {navLinks.map((item) => {
                const target = sanitizeSafeUrl(item.to) || '/';
                return (
                  <Link
                    key={item.id}
                    to={target}
                    className="px-3 py-3 rounded-[4px] text-base font-medium text-[var(--ink)] hover:bg-[var(--stone)]/40"
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="my-3 border-t border-[var(--stone)]" />
              {user ? (
                <>
                  <Link to="/dashboard" className="px-3 py-3 rounded-[4px] text-base font-medium text-[var(--ink)]">
                    Dashboard
                  </Link>
                  <Link to="/saved" className="px-3 py-3 rounded-[4px] text-base font-medium text-[var(--ink)]">
                    Saved Flats ({savedIds.size})
                  </Link>
                  <Link to="/enquiries" className="px-3 py-3 rounded-[4px] text-base font-medium text-[var(--ink)]">
                    My Enquiries
                  </Link>
                  <Link to="/profile" className="px-3 py-3 rounded-[4px] text-base font-medium text-[var(--ink)]">
                    Profile
                  </Link>
                  {isOwnerOrAdmin && (
                    <Link to="/my-listings" className="px-3 py-3 rounded-[4px] text-base font-medium text-[var(--ink)]">
                      My Listings
                    </Link>
                  )}
                  {isAdmin && (
                    <Link to="/admin" className="px-3 py-3 rounded-[4px] text-base font-semibold text-[var(--accent)]">
                      Admin Console
                    </Link>
                  )}
                </>
              ) : (
                <div className="flex flex-col gap-2.5 pt-2">
                  <Link to="/login">
                    <Button variant="primary" fullWidth>
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="secondary" fullWidth>
                      Create account
                    </Button>
                  </Link>
                </div>
              )}
              <div className="mt-4">
                <Link to={user ? '/my-listings/new' : '/register?role=owner'}>
                  <Button variant="accent" fullWidth>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    List your flat
                  </Button>
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
