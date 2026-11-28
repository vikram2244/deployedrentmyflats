import React, { createContext, useContext, useState } from 'react';
import type { Listing } from '../types';

interface CompareContextValue {
  compareItems: Listing[];
  isModalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  toggleCompare: (listing: Listing) => 'added' | 'removed' | 'full';
  removeCompare: (listingId: string) => void;
  clearCompare: () => void;
  isInCompare: (listingId: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareItems, setCompareItems] = useState<Listing[]>([]);
  const [isModalOpen, setModalOpen] = useState(false);

  const toggleCompare = (listing: Listing): 'added' | 'removed' | 'full' => {
    const exists = compareItems.some((item) => item.id === listing.id);
    if (exists) {
      setCompareItems((prev) => prev.filter((item) => item.id !== listing.id));
      return 'removed';
    }
    if (compareItems.length >= 4) {
      return 'full';
    }
    setCompareItems((prev) => [...prev, listing]);
    return 'added';
  };

  const removeCompare = (listingId: string) => {
    setCompareItems((prev) => prev.filter((item) => item.id !== listingId));
  };

  const clearCompare = () => {
    setCompareItems([]);
    setModalOpen(false);
  };

  const isInCompare = (listingId: string) => compareItems.some((item) => item.id === listingId);

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        isModalOpen,
        setModalOpen,
        toggleCompare,
        removeCompare,
        clearCompare,
        isInCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
}
