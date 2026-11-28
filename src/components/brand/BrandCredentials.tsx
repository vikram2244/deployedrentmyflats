import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { COMPANY_PROFILE } from '../../data/companyProfile';
import { RentMyFlatsLogo } from './RentMyFlatsLogo';

function ExploreQrGraphic() {
  const modules = [
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1],
    [0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0],
    [1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    [0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1],
  ];

  return (
    <svg
      viewBox="0 0 22 22"
      className="w-20 h-20 bg-white p-1.5 rounded-[4px] border border-[var(--stone)] shrink-0"
      role="img"
      aria-label="Scan to explore Rent My Flats rental properties"
    >
      {modules.map((row, y) =>
        row.map((cell, x) =>
          cell ? <rect key={`${x}-${y}`} x={x + 1} y={y + 1} width="1" height="1" fill="#0E294B" /> : null
        )
      )}
    </svg>
  );
}

export function BrandCredentials({ showKitPreview: _unused = false }: { showKitPreview?: boolean }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Official Visiting Card — Front */}
      <div className="lg:col-span-5 rounded-[8px] overflow-hidden border border-[var(--stone)] bg-white flex flex-col sm:flex-row">
        <div className="sm:w-[48%] p-5 flex flex-col justify-center bg-white">
          <RentMyFlatsLogo size="sm" showTagline={false} />
          <p className="mt-2 text-xs font-medium text-[#475569] leading-snug">
            {COMPANY_PROFILE.tagline}
          </p>
          <div className="mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-[#0E294B] to-[#1E8E3E]" />
        </div>
        <div className="sm:w-[52%] p-5 bg-[#0E294B] text-[#FAF8F4] flex flex-col justify-center space-y-3 min-w-0">
          <div>
            <p className="font-display text-xl font-medium text-white">
              {COMPANY_PROFILE.founderName}
            </p>
            <p className="text-xs text-[#C9C1B3]">{COMPANY_PROFILE.founderRole}</p>
          </div>
          <div className="space-y-2 text-xs text-[#E8E3DA] pt-2 border-t border-white/15">
            <a
              href={COMPANY_PROFILE.phoneHref}
              className="flex items-center gap-2 hover:text-white tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
              <span>{COMPANY_PROFILE.phone}</span>
            </a>
            <a
              href={`mailto:${COMPANY_PROFILE.email}`}
              className="flex items-center gap-2 hover:text-white break-all"
            >
              <Mail className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
              <span>{COMPANY_PROFILE.email}</span>
            </a>
            <span className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
              <span>{COMPANY_PROFILE.website}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Official Visiting Card — Back (Services + QR + Areas) */}
      <div className="lg:col-span-4 rounded-[8px] overflow-hidden border border-[var(--stone)] bg-[var(--paper-elevated)] flex flex-col justify-between">
        <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <ul className="space-y-2 text-xs font-medium text-[var(--ink)]">
            {COMPANY_PROFILE.cardHighlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-[#1E8E3E] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/properties?type=rent"
            className="flex sm:flex-col items-center gap-3 sm:gap-1.5 text-left sm:text-center group shrink-0"
            title="Explore Rental Properties"
          >
            <ExploreQrGraphic />
            <span className="text-[11px] font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] leading-tight sm:max-w-[92px]">
              Scan &amp; Explore Rental Properties
            </span>
          </Link>
        </div>
        <div className="bg-[#0E294B] text-[#FAF8F4] px-4 py-3 text-xs flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 text-[#4ADE80] mt-0.5 shrink-0" aria-hidden="true" />
          <span className="leading-snug">{COMPANY_PROFILE.serviceAreasLine}</span>
        </div>
      </div>

      {/* Official Employee ID Badge */}
      <div className="lg:col-span-3 rounded-[8px] overflow-hidden border border-[var(--stone)] bg-[var(--paper-elevated)] flex flex-col justify-between">
        <div className="p-5 text-center space-y-3">
          <div className="flex justify-center">
            <RentMyFlatsLogo size="sm" showTagline={false} />
          </div>
          <div className="w-14 h-14 mx-auto rounded-[6px] bg-[#0E294B] text-[#FAF8F4] flex items-center justify-center font-display text-xl font-medium border-2 border-[#1E8E3E]">
            NV
          </div>
          <div>
            <p className="font-semibold text-[var(--ink)] text-base">
              {COMPANY_PROFILE.founderName}
            </p>
            <p className="text-xs text-[var(--muted)]">{COMPANY_PROFILE.founderRole}</p>
          </div>
          <div className="pt-2.5 border-t border-[var(--stone)] space-y-1 text-xs">
            <p className="font-mono-num font-semibold text-[var(--ink)] inline-flex items-center gap-1.5">
              <BadgeCheck className="w-3.5 h-3.5 text-[#1E8E3E]" aria-hidden="true" />
              Employee ID: {COMPANY_PROFILE.employeeId}
            </p>
            <p className="text-[var(--muted)] tabular-nums">{COMPANY_PROFILE.phone}</p>
          </div>
        </div>
        <div className="h-1.5 bg-gradient-to-r from-[#0E294B] via-[#0F766E] to-[#1E8E3E]" />
      </div>
    </div>
  );
}
