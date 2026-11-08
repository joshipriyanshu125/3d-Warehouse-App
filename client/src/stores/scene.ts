import { create } from 'zustand';
import type { Selection } from '@/types';

interface SceneState {
  selection: Selection | null;
  inspectorOpen: boolean;
  labelsVisible: boolean;
  focusTarget: Selection | null;
  focusNonce: number;
  resetNonce: number;
  pendingFocus: Selection | null;
  setSelection: (selection: Selection | null) => void;
  focusSelection: (selection: Selection) => void;
  closeInspector: () => void;
  toggleLabels: () => void;
  requestReset: () => void;
  setPendingFocus: (selection: Selection | null) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  selection: null,
  inspectorOpen: true,
  labelsVisible: true,
  focusTarget: null,
  focusNonce: 0,
  resetNonce: 0,
  pendingFocus: null,

  setSelection: (selection) =>
    set({ selection, inspectorOpen: selection ? true : false }),

  focusSelection: (selection) =>
    set((state) => ({
      selection,
      inspectorOpen: true,
      focusTarget: selection,
      focusNonce: state.focusNonce + 1,
    })),

  closeInspector: () => set({ inspectorOpen: false }),

  toggleLabels: () => set((state) => ({ labelsVisible: !state.labelsVisible })),

  requestReset: () => set((state) => ({ resetNonce: state.resetNonce + 1 })),

  setPendingFocus: (pendingFocus) => set({ pendingFocus }),
}));
