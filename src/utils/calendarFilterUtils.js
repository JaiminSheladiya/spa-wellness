export const RESOURCE_FILTER_OPTIONS = [
  { key: 'rooms', label: 'Rooms' },
  { key: 'sofa', label: 'Sofa' },
  { key: 'monkey', label: 'Monkey Chair' },
];

export const GENDER_GROUP_OPTIONS = [
  { value: 'all', label: 'All Therapist' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

function normStatus(s) {
  return String(s || '').toLowerCase().replace(/_/g, ' ').trim();
}

export const BOOKING_STATUS_FILTER_OPTIONS = [
  { id: 'confirmed', label: 'Confirmed', dotColor: '#93C5FD', test: (n) => n === 'confirmed' },
  { id: 'unconfirmed', label: 'Unconfirmed', dotColor: '#FB923C', test: (n) => n.includes('unconfirmed') },
  {
    id: 'checked_in',
    label: 'Checked In',
    dotColor: '#F9A8D4',
    test: (n) => (n.includes('checked-in') || n === 'checked in') && !n.includes('in progress'),
  },
  {
    id: 'checkin_progress',
    label: 'Check-in (In Progress)',
    dotColor: '#F472B6',
    test: (n) => n.includes('in progress'),
  },
  { id: 'cancelled', label: 'Cancelled', dotColor: '#94A3B8', test: (n) => n.includes('cancel') },
  { id: 'holding', label: 'Holding', dotColor: '#FB923C', test: (n) => n.includes('holding') },
  { id: 'completed', label: 'Completed', dotColor: '#9CA3AF', test: (n) => n === 'completed' },
  {
    id: 'no_show',
    label: 'No Show',
    dotColor: '#7DD3FC',
    test: (n) => n.includes('no show') || n.includes('no-show'),
  },
];

export const DEFAULT_BOOKING_STATUS_IDS = BOOKING_STATUS_FILTER_OPTIONS.map((o) => o.id);

export const DEFAULT_CALENDAR_FILTERS = {
  service_id: 1,
  genderGroup: 'all',
  resourceKeys: [],
  bookingStatusIds: [...DEFAULT_BOOKING_STATUS_IDS],
  therapistIds: null,
};

export function normalizeBookingStatusRaw(booking) {
  return normStatus(booking?.booking_status);
}

export function bookingMatchesCustomerSearch(booking, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  const name = String(booking?.customer_name || booking?.booking_customer_name || '').toLowerCase();
  const phoneRaw = String(booking?.mobile_number || '').replace(/\D/g, '');
  const qDigits = q.replace(/\D/g, '');
  if (name.includes(q)) return true;
  if (qDigits.length >= 2 && phoneRaw.includes(qDigits)) return true;
  return false;
}

export function bookingMatchesResourceKeys(booking, resourceKeys) {
  if (!resourceKeys || resourceKeys.length === 0) return true;
  const room = String(booking?.room_name || '').toLowerCase();
  if (!room) return false;
  return resourceKeys.some((key) => {
    if (key === 'sofa') return room.includes('sofa');
    if (key === 'monkey') return room.includes('monkey');
    if (key === 'rooms') {
      return (/(bed|room)/i.test(room) && !/sofa|monkey/i.test(room)) || /\broom\b/i.test(room);
    }
    return false;
  });
}

export function bookingPassesStatusFilter(booking, selectedIds) {
  if (!selectedIds || selectedIds.length === 0) return false;
  const n = normalizeBookingStatusRaw(booking);
  const opts = BOOKING_STATUS_FILTER_OPTIONS.filter((o) => selectedIds.includes(o.id));
  return opts.some((o) => o.test(n));
}

export function filterBookingsForCalendar(bookings, filters, customerSearch) {
  if (!Array.isArray(bookings)) return [];
  const q = String(customerSearch || '').trim();
  return bookings.filter((b) => {
    if (!bookingMatchesCustomerSearch(b, q)) return false;
    if (!bookingPassesStatusFilter(b, filters.bookingStatusIds)) return false;
    if (!bookingMatchesResourceKeys(b, filters.resourceKeys)) return false;
    return true;
  });
}

export function therapistPassesGender(therapist, genderGroup) {
  if (!genderGroup || genderGroup === 'all') return true;
  const g = String(therapist?.gender || '').toLowerCase();
  if (genderGroup === 'male') return g === 'male';
  if (genderGroup === 'female') return g === 'female';
  return true;
}

export function filterTherapistsBySelection(therapists, therapistIds) {
  if (!Array.isArray(therapists)) return [];
  if (therapistIds == null) return therapists;
  if (therapistIds.length === 0) return [];
  const set = new Set(therapistIds.map(Number));
  return therapists.filter((t) => set.has(Number(t.id)));
}
