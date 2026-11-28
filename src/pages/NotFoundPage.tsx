import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found', 'The requested page on Rent My Flats could not be found.', {
    noIndex: true,
  });

  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center">
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-10">
        <div className="w-12 h-12 mx-auto rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] flex items-center justify-center text-[var(--accent)]">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)] tabular-nums">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
          We could not find that page.
        </h1>
        <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
          The address may have changed or the flat listing may no longer be available. Use the links
          below to continue browsing.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="primary">Return home</Button>
          </Link>
          <Link to="/properties">
            <Button variant="secondary">Browse flats</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
