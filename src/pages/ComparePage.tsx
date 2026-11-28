import { Link } from 'react-router-dom';
import { ArrowLeft, Ban, GitCompareArrows, Printer, Trash2, X } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { formatArea, formatPrice } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SafeImage } from '../components/ui/SafeImage';

export function ComparePage() {
  const { settings } = useSiteConfig();
  const { compareItems, removeCompare, clearCompare } = useCompare();

  useDocumentTitle(
    'Compare Flats',
    `Compare up to 4 flats side by side on ${settings.siteName}.`
  );

  if (!settings.features.comparisonEnabled) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-16">
        <EmptyState
          icon={<Ban className="w-6 h-6" aria-hidden="true" />}
          title="Comparison tool is currently disabled"
          description={`Flat comparison has been turned off in ${settings.siteName} site settings.`}
          action={
            <Link to="/properties">
              <Button variant="primary">Browse flats</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--stone)] no-print">
        <div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to listings
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            Compare flats ({compareItems.length}/4)
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Side-by-side specifications, pricing, floor level, and amenities.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {compareItems.length > 0 && (
            <>
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="w-4 h-4" aria-hidden="true" />
                Print sheet
              </Button>
              <Button variant="ghost" size="sm" onClick={clearCompare}>
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Clear all
              </Button>
            </>
          )}
          <Link to="/properties">
            <Button variant="primary" size="sm">
              Add flats
            </Button>
          </Link>
        </div>
      </div>

      {compareItems.length === 0 ? (
        <EmptyState
          icon={<GitCompareArrows className="w-6 h-6" aria-hidden="true" />}
          title="No flats selected for comparison"
          description="Click the Compare button on up to 4 listings while browsing to inspect their pricing, area, floor, and amenities side by side."
          action={
            <Link to="/properties">
              <Button variant="primary">Browse listings</Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px]">
          <table className="w-full text-left border-collapse text-sm min-w-[680px]">
            <thead>
              <tr className="border-b border-[var(--stone)] align-top">
                <th className="p-4 w-44 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                  Specification
                </th>
                {compareItems.map((item) => (
                  <th key={item.id} className="p-4 min-w-[220px] align-top">
                    <div className="space-y-3">
                      <div className="relative aspect-[16/10] rounded-[4px] overflow-hidden border border-[var(--stone)] bg-[var(--paper)]">
                        <SafeImage
                          src={item.coverImage || item.imageUrls[0] || ''}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${item.title} from comparison`}
                          onClick={() => removeCompare(item.id)}
                          className="no-print absolute top-2 right-2 w-7 h-7 rounded-[3px] bg-[var(--ink)]/80 text-[var(--paper)] flex items-center justify-center hover:bg-[var(--ink)] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <Link
                        to={`/properties/${item.id}`}
                        className="block font-display text-lg font-medium text-[var(--ink)] hover:text-[var(--accent)] leading-snug"
                      >
                        {item.title}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Price</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 font-bold text-[var(--accent)] tabular-nums">
                    {formatPrice(item.price, item.currency, item.listingType)}
                    {item.negotiable && (
                      <span className="block text-[11px] font-normal text-[var(--muted)]">
                        Negotiable
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Purpose</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)]">
                    {item.listingType === 'rent' ? 'For Rent' : 'For Sale'} · {item.propertyType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Location</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)]">
                    {item.locality}, {item.city}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Configuration</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)] tabular-nums">
                    {item.bedrooms} Bed · {item.bathrooms} Bath
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Floor Area</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)] tabular-nums">
                    {formatArea(item.area, item.areaUnit)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Floor Level</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)] tabular-nums">
                    Floor {item.floorNumber} of {item.totalFloors}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Furnishing</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)]">{item.furnishing}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Parking</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)]">{item.parking || '—'}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)]">Property Age</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-[var(--ink)]">{item.propertyAge || '—'}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[var(--muted)] align-top">Amenities</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {item.amenities.map((a) => (
                        <span
                          key={a}
                          className="px-2 py-0.5 rounded-[3px] text-xs bg-[var(--paper)] border border-[var(--stone)] text-[var(--ink-soft)]"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr className="no-print">
                <td className="p-4 font-semibold text-[var(--muted)]">Details</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4">
                    <Link to={`/properties/${item.id}`}>
                      <Button variant="primary" size="sm" fullWidth>
                        View flat &amp; enquire
                      </Button>
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
