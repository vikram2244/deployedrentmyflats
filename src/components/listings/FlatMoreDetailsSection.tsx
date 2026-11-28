import {
  Building2,
  Compass,
  Droplets,
  FileCheck2,
  Navigation,
  PawPrint,
  ShieldCheck,
  Wallet,
  Zap,
} from 'lucide-react';
import type { Listing } from '../../types';
import { formatArea, formatExactCurrency } from '../../utils/format';

interface FlatMoreDetailsSectionProps {
  listing: Listing;
}

export function FlatMoreDetailsSection({ listing }: FlatMoreDetailsSectionProps) {
  const financialRows: { label: string; value: string }[] = [];

  if (listing.listingType === 'rent') {
    financialRows.push({
      label: 'Monthly rent',
      value: formatExactCurrency(listing.price, listing.currency),
    });
  } else {
    financialRows.push({
      label: 'Asking price',
      value: formatExactCurrency(listing.price, listing.currency),
    });
  }

  if (listing.securityDeposit !== undefined && listing.securityDeposit > 0) {
    financialRows.push({
      label: 'Security deposit',
      value: formatExactCurrency(listing.securityDeposit, listing.currency),
    });
  }
  if (listing.maintenanceFee !== undefined && listing.maintenanceFee > 0) {
    financialRows.push({
      label: 'Monthly maintenance',
      value: `${formatExactCurrency(listing.maintenanceFee, listing.currency)} / mo`,
    });
  }
  if (listing.availableFrom) {
    financialRows.push({ label: 'Available from', value: listing.availableFrom });
  }
  if (listing.leaseTerm) {
    financialRows.push({ label: 'Lease & lock-in term', value: listing.leaseTerm });
  }
  if (listing.preferredTenants) {
    financialRows.push({ label: 'Preferred tenants', value: listing.preferredTenants });
  }
  financialRows.push({
    label: 'Price terms',
    value: listing.negotiable ? 'Open to reasonable negotiation' : 'Fixed price',
  });

  const buildingRows: { label: string; value: string; icon?: typeof Building2 }[] = [];
  if (listing.societyName) {
    buildingRows.push({
      label: 'Society / project',
      value: listing.societyName,
      icon: Building2,
    });
  }
  if (listing.carpetArea && listing.carpetArea > 0) {
    buildingRows.push({
      label: 'Carpet area',
      value: formatArea(listing.carpetArea, listing.areaUnit),
    });
  }
  if (listing.balconies !== undefined) {
    buildingRows.push({
      label: 'Balconies',
      value:
        listing.balconies === 0
          ? 'None'
          : `${listing.balconies} ${listing.balconies === 1 ? 'balcony' : 'balconies'}`,
    });
  }
  if (listing.facing) {
    buildingRows.push({ label: 'Entrance facing', value: listing.facing, icon: Compass });
  }
  if (listing.flooringType) {
    buildingRows.push({ label: 'Flooring', value: listing.flooringType });
  }
  if (listing.waterSupply) {
    buildingRows.push({ label: 'Water supply', value: listing.waterSupply, icon: Droplets });
  }
  if (listing.powerBackup) {
    buildingRows.push({ label: 'Power backup', value: listing.powerBackup, icon: Zap });
  }
  if (listing.reraId) {
    buildingRows.push({ label: 'RERA / registration ID', value: listing.reraId, icon: FileCheck2 });
  }
  if (listing.gatedSecurity !== undefined) {
    buildingRows.push({
      label: 'Gated security',
      value: listing.gatedSecurity ? 'Yes — 24×7 guarded & CCTV' : 'Standard building access',
      icon: ShieldCheck,
    });
  }
  if (listing.petFriendly !== undefined) {
    buildingRows.push({
      label: 'Pet policy',
      value: listing.petFriendly ? 'Pet friendly (subject to society bylaws)' : 'No pets permitted',
      icon: PawPrint,
    });
  }

  const landmarks = listing.nearbyLandmarks ?? [];
  const houseRules = listing.houseRules ?? [];

  return (
    <section aria-labelledby="more-details-heading" className="pt-2 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
          Complete flat dossier
        </p>
        <h2
          id="more-details-heading"
          className="mt-1 font-display text-2xl font-medium text-[var(--ink)]"
        >
          More flat details
        </h2>
      </div>

      {/* Financial & Lease Terms + Building & Utility Specs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--stone)]">
            <Wallet className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Financial &amp; occupancy terms
            </h3>
          </div>
          <dl className="mt-3 divide-y divide-[var(--stone)]/70 text-sm">
            {financialRows.map((row) => (
              <div key={row.label} className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs text-[var(--muted)] shrink-0">{row.label}</dt>
                <dd className="text-xs sm:text-sm font-medium text-[var(--ink)] text-right tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--stone)]">
            <Building2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Building &amp; utility specifications
            </h3>
          </div>
          {buildingRows.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--muted)] leading-relaxed">
              Additional architectural, utility, and RERA details can be updated by the owner or
              administrator anytime.
            </p>
          ) : (
            <dl className="mt-3 divide-y divide-[var(--stone)]/70 text-sm">
              {buildingRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-xs text-[var(--muted)] shrink-0">{row.label}</dt>
                  <dd className="text-xs sm:text-sm font-medium text-[var(--ink)] text-right tabular-nums break-words max-w-[65%]">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {/* Nearby Landmarks & House Rules */}
      {(landmarks.length > 0 || houseRules.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {landmarks.length > 0 && (
            <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5">
              <div className="flex items-center gap-2 pb-3 border-b border-[var(--stone)]">
                <Navigation className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  Nearby landmarks &amp; commute
                </h3>
              </div>
              <ul className="mt-3 space-y-2.5 text-sm text-[var(--ink-soft)]">
                {landmarks.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="flex items-start gap-2.5">
                    <span
                      className="text-xs font-semibold text-[var(--accent)] tabular-nums mt-0.5 shrink-0"
                      aria-hidden="true"
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {houseRules.length > 0 && (
            <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5">
              <div className="flex items-center gap-2 pb-3 border-b border-[var(--stone)]">
                <ShieldCheck className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  House rules &amp; handover notes
                </h3>
              </div>
              <ul className="mt-3 space-y-2.5 text-sm text-[var(--ink-soft)]">
                {houseRules.map((rule, idx) => (
                  <li key={`${rule}-${idx}`} className="flex items-start gap-2.5">
                    <span
                      className="text-xs font-semibold text-[var(--accent)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    >
                      ·
                    </span>
                    <span className="leading-relaxed">{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
