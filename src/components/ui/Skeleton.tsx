export function ListingCardSkeleton({ variant = 'grid' }: { variant?: 'grid' | 'list' }) {
  if (variant === 'list') {
    return (
      <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-[280px] h-[200px] shrink-0 shimmer-stone" />
        <div className="p-5 flex-1 space-y-3">
          <div className="flex justify-between gap-4">
            <div className="h-5 w-2/3 shimmer-stone rounded-[2px]" />
            <div className="h-6 w-24 shimmer-stone rounded-[2px]" />
          </div>
          <div className="h-4 w-1/3 shimmer-stone rounded-[2px]" />
          <div className="h-4 w-1/2 shimmer-stone rounded-[2px]" />
          <div className="pt-4 border-t border-[var(--stone)] flex justify-between">
            <div className="h-8 w-20 shimmer-stone rounded-[2px]" />
            <div className="h-8 w-28 shimmer-stone rounded-[2px]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] overflow-hidden">
      <div className="aspect-[4/3] w-full shimmer-stone" />
      <div className="p-4 space-y-2.5">
        <div className="h-5 w-4/5 shimmer-stone rounded-[2px]" />
        <div className="h-4 w-1/2 shimmer-stone rounded-[2px]" />
        <div className="h-6 w-1/3 shimmer-stone rounded-[2px]" />
        <div className="h-4 w-3/4 shimmer-stone rounded-[2px]" />
      </div>
    </div>
  );
}

export function TableRowSkeleton({ cols = 6 }: { cols?: number }) {
  return (
    <tr className="border-b border-[var(--stone)]">
      {Array.from({ length: cols }).map((_, idx) => (
        <td key={idx} className="px-4 py-3.5">
          <div className="h-4 w-full shimmer-stone rounded-[2px]" />
        </td>
      ))}
    </tr>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="aspect-[16/9] w-full shimmer-stone rounded-[4px]" />
          <div className="h-9 w-3/4 shimmer-stone rounded-[2px]" />
          <div className="h-5 w-1/3 shimmer-stone rounded-[2px]" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-20 shimmer-stone rounded-[4px]" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="h-96 shimmer-stone rounded-[4px]" />
        </div>
      </div>
    </div>
  );
}
