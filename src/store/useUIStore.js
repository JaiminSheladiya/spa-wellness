import { create } from 'zustand';

export const useUIStore = create((set) => ({
  drawerOpen: false,
  selectedBookingId: null,
  drawerMode: 'view',
  globalLoading: false,
  pendingCreateSlot: null,
  drawerViewOnly: false,

  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setSelectedBookingId: (selectedBookingId) => set({ selectedBookingId }),
  setDrawerMode: (drawerMode) => set({ drawerMode }),
  setGlobalLoading: (globalLoading) => set({ globalLoading }),
  setPendingCreateSlot: (pendingCreateSlot) => set({ pendingCreateSlot }),
  clearPendingCreateSlot: () => set({ pendingCreateSlot: null }),
  setDrawerViewOnly: (drawerViewOnly) => set({ drawerViewOnly }),
}));

export default useUIStore;
