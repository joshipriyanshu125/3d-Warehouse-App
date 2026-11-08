import { create } from 'zustand';

const STORAGE_KEY = 'waretrack.site';

function readStoredSite() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

interface SiteState {
  siteId: string | null;
  setSiteId: (siteId: string) => void;
}

export const useSiteStore = create<SiteState>((set) => ({
  siteId: readStoredSite(),
  setSiteId: (siteId) => {
    if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, siteId);
    set({ siteId });
  },
}));
