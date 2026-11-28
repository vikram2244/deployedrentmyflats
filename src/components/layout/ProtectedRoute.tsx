import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireStaffOrAdmin?: boolean;
  requireOwnerOrAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
  requireStaffOrAdmin = false,
  requireOwnerOrAdmin = false,
}: ProtectedRouteProps) {
  const { user, loading, isAdmin, isStaffOrAdmin, isOwnerOrAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-16">
        <div className="h-8 w-56 shimmer-stone rounded-[2px]" />
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-28 shimmer-stone rounded-[4px]" />
          <div className="h-28 shimmer-stone rounded-[4px]" />
          <div className="h-28 shimmer-stone rounded-[4px]" />
        </div>
      </div>
    );
  }

  if (!user) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-10">
          <div className="w-12 h-12 mx-auto rounded-[4px] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-medium text-[var(--ink)]">
            Administrator access required
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
            Your account does not hold verified administrator privileges. Admin access is granted
            exclusively through the server-controlled allowlist.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="primary">Go to Dashboard</Button>
            </Link>
            <Link to="/">
              <Button variant="secondary">Return Home</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (requireStaffOrAdmin && !isStaffOrAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-10">
          <div className="w-12 h-12 mx-auto rounded-[4px] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-medium text-[var(--ink)]">
            Authorized staff access required
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
            This resource is restricted to authorized staff or administrators.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="primary">Go to Dashboard</Button>
            </Link>
            <Link to="/">
              <Button variant="secondary">Return Home</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (requireOwnerOrAdmin && !isOwnerOrAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-10">
          <div className="w-12 h-12 mx-auto rounded-[4px] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-medium text-[var(--ink)]">
            Owner account required
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
            Your account is registered as a Buyer. To publish and manage flats, contact an
            administrator to upgrade your role to Owner, or register an Owner account.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="primary">Back to Dashboard</Button>
            </Link>
            <Link to="/contact">
              <Button variant="secondary">Contact Advisory</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
