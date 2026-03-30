import { create } from 'zustand';

export const useBookingStore = create((set) => ({
  bookingsMap: new Map(),

  setBookings: (bookingsMapOrArray) => {
    let map = new Map();
    if (bookingsMapOrArray instanceof Map) {
      map = new Map(bookingsMapOrArray);
    } else if (Array.isArray(bookingsMapOrArray)) {
      for (const b of bookingsMapOrArray) {
        if (b && b.id !== undefined) map.set(b.id, b);
      }
    }
    set({ bookingsMap: map });
  },

  updateBooking: (booking) => {
    if (!booking || booking.id === undefined) return;
    set((state) => {
      const map = new Map(state.bookingsMap);
      map.set(booking.id, booking);
      return { bookingsMap: map };
    });
  },

  removeBooking: (bookingId) => {
    set((state) => {
      const map = new Map(state.bookingsMap);
      map.delete(bookingId);
      return { bookingsMap: map };
    });
  },

  removeAllItemsForBooking: (parentBookingId) =>
    set((state) => {
      if (parentBookingId == null) return state;
      const map = new Map(state.bookingsMap);
      for (const [k, v] of [...map.entries()]) {
        if (v.booking_id === parentBookingId) map.delete(k);
      }
      return { bookingsMap: map };
    }),
}));

export default useBookingStore;
