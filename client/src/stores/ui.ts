import { create } from 'zustand';

const PIN_KEY = 'waretrack.pinned';

function readPinned(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PIN_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

interface UiState {
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  pinned: string[];
  togglePinned: (key: string) => void;
  mobileTab: 'shipment' | 'ops' | 'details';
  setMobileTab: (tab: UiState['mobileTab']) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  commandOpen: false,
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  pinned: readPinned(),
  togglePinned: (key) => {
    const current = get().pinned;
    const next = current.includes(key) ? current.filter((item) => item !== key) : [...current, key];
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PIN_KEY, JSON.stringify(next));
    }
    set({ pinned: next });
  },
  mobileTab: 'shipment',
  setMobileTab: (mobileTab) => set({ mobileTab }),
}));
