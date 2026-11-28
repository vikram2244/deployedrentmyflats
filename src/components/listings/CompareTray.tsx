import { Link } from 'react-router-dom';
import { Scale, X } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { formatArea, formatPrice } from '../../utils/format';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SafeImage } from '../ui/SafeImage';

export function CompareTray() {
  const { compareItems, isModalOpen, setModalOpen, removeCompare, clearCompare } = useCompare();

  if (compareItems.length === 0) return null;

  return (
    <>
      <div
        role="region"
        aria-label="Flat comparison tray"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-3xl bg-[#0E1B2A] text-[#FAF8F4] border border-white/15 rounded-[4px] shadow-xl px-4 py-3 flex items-center justify-between gap-4 no-print"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Scale className="w-4 h-4 text-[#14B8A6] shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium whitespace-nowrap">
            <span className="tabular-nums font-semibold">{compareItems.length}</span>{' '}
            {compareItems.length === 1 ? 'flat selected' : 'flats selected'}
          </p>
          <div className="hidden sm:flex items-center gap-2 overflow-x-auto">
            {compareItems.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[4px] bg-white/10 text-xs max-w-[140px]"
              >
                <span className="truncate">{item.locality}</span>
                <button
                  type="button"
                  onClick={() => removeCompare(item.id)}
                  aria-label={`Remove ${item.title} from comparison`}
                  className="hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-medium text-[#C9C1B3] hover:text-white px-2 py-1.5 cursor-pointer"
          >
            Clear
          </button>
          <Button
            variant="accent"
            size="sm"
            disabled={compareItems.length < 2}
            onClick={() => setModalOpen(true)}
          >
            Compare Flats
          </Button>
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setModalOpen(false)}
        title="Compare Selected Flats"
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--stone)]">
                <th className="py-3 pr-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--muted)] w-36">
                  Specification
                </th>
                {compareItems.map((item) => (
                  <th key={item.id} className="py-3 px-4 min-w-[200px] align-top">
                    <div className="aspect-[4/3] rounded-[4px] overflow-hidden border border-[var(--stone)] mb-2.5">
                      <SafeImage
                        src={item.coverImage || item.imageUrls[0] || ''}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <Link
                      to={`/properties/${item.id}`}
                      onClick={() => setModalOpen(false)}
                      className="font-semibold text-[var(--ink)] hover:text-[var(--accent)] line-clamp-2"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs font-normal text-[var(--muted)] mt-0.5">
                      {item.locality}, {item.city}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--stone)]">
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Price</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 font-bold text-[var(--accent)] tabular-nums">
                    {formatPrice(item.price, item.currency, item.listingType)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Type</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-[var(--ink)]">
                    {item.propertyType} ({item.listingType === 'rent' ? 'Rent' : 'Sale'})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Bedrooms / Baths</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-[var(--ink)] tabular-nums">
                    {item.bedrooms} bd · {item.bathrooms} ba
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Area</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-[var(--ink)] tabular-nums">
                    {formatArea(item.area, item.areaUnit)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Floor</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-[var(--ink)] tabular-nums">
                    Floor {item.floorNumber} of {item.totalFloors}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Furnishing</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-[var(--ink)]">
                    {item.furnishing}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Parking</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-[var(--ink)]">
                    {item.parking}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[var(--muted)]">Amenities</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="py-3 px-4 text-xs text-[var(--ink-soft)] leading-relaxed">
                    {item.amenities.join(' · ') || '—'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
