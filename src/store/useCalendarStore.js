import { create } from 'zustand';
import dayjs from 'dayjs';

import { DEFAULT_CALENDAR_FILTERS } from '../utils/calendarFilterUtils';

export const useCalendarStore = create((set) => ({
  selectedDate: dayjs(),
  visibleTherapists: [],
  filters: { ...DEFAULT_CALENDAR_FILTERS },
  timeRange: { start: '08:00', end: '22:00' },
  displayIntervalMinutes: 15,
  bookingOutletId: 1,
  bookingOutletTypeId: 2,
  bookingOutletLabel: 'Liat Towers',

  setSelectedDate: (selectedDateOrUpdater) =>
    set((state) => {
      let current = state.selectedDate;
      if (typeof current === 'function') current = dayjs();
      else if (!dayjs.isDayjs(current) || !current.isValid()) {
        const parsed = dayjs(current);
        current = parsed.isValid() ? parsed : dayjs();
      }
      const raw =
        typeof selectedDateOrUpdater === 'function'
          ? selectedDateOrUpdater(current)
          : selectedDateOrUpdater;
      if (raw == null) return { selectedDate: dayjs() };
      const next = dayjs.isDayjs(raw) ? raw : dayjs(raw);
      return { selectedDate: next.isValid() ? next : dayjs() };
    }),
  setBookingOutletContext: ({ outletId, outletTypeId, label }) =>
    set({
      bookingOutletId: outletId,
      bookingOutletTypeId: outletTypeId,
      bookingOutletLabel: label || 'Outlet',
    }),
  setVisibleTherapists: (visibleTherapists) => set({ visibleTherapists }),
  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),
  resetCalendarFilters: () => set({ filters: { ...DEFAULT_CALENDAR_FILTERS } }),
  setTimeRange: (timeRange) => set({ timeRange }),
  setDisplayIntervalMinutes: (displayIntervalMinutes) => set({ displayIntervalMinutes }),
}));

export default useCalendarStore;
