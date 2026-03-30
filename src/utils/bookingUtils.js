const CARD_BG_CONFIRMED = '#E0F2FE';
const CARD_BG_IN_PROGRESS = '#FCE7F3';
const CARD_BG_NEUTRAL = '#F3F4F6';
const CARD_TEXT = '#1E293B';

export function getTherapistId(booking) {
  return booking?.therapist_id ?? null;
}

function normalizeStatus(booking) {
  const statusValue = typeof booking === 'object' ? booking?.booking_status : booking;
  return String(statusValue || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .trim();
}

export function getBookingStatusColor(statusOrBooking) {
  const s = normalizeStatus(statusOrBooking);
  if (s === 'confirmed') return CARD_BG_CONFIRMED;
  if (s === 'in progress' || s === 'check-in') return CARD_BG_IN_PROGRESS;
  if (s === 'cancelled' || s === 'canceled' || s === 'no-show' || s === 'no show') return CARD_BG_NEUTRAL;
  return CARD_BG_NEUTRAL;
}

export function getBookingCardTextColor() {
  return CARD_TEXT;
}

export function getBookingServiceTitle(booking) {
  const d = Number(booking?.duration ?? booking?.totalDuration ?? 0);
  const svc = String(booking?.service || '').trim() || 'Service';
  if (Number.isFinite(d) && d > 0) return `${d} Min ${svc}`;
  return svc;
}

export function formatBookingPhone(booking) {
  const raw = String(booking?.mobile_number || '').trim();
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 8) return digits.slice(-8);
  return digits || raw;
}

export function hasBookingNotes(booking) {
  const n = booking?.note || booking?.notes || booking?.sales_note;
  return n != null && String(n).trim() !== '';
}

export function hasRoomAssigned(booking) {
  return Boolean(booking?.room_name || booking?.room_id);
}

export function getSourceInitial(booking) {
  const src = String(booking?.source || '').trim();
  return src ? src.charAt(0).toUpperCase() : '·';
}

export function getStatusFooterMeta(booking) {
  const s = normalizeStatus(booking);
  if (s === 'confirmed') return { letter: 'C', bg: '#22C55E', color: '#fff' };
  if (s === 'in progress' || s === 'check-in') return { letter: 'P', bg: '#F59E0B', color: '#fff' };
  if (s === 'cancelled' || s === 'canceled') return { letter: 'X', bg: '#EF4444', color: '#fff' };
  if (s === 'no-show' || s === 'no show') return { letter: 'N', bg: '#94A3B8', color: '#fff' };
  return { letter: '?', bg: '#CBD5E1', color: '#fff' };
}

export function getBookingClientName(booking) {
  return booking?.customer_name || booking?.booking_customer_name || 'Guest';
}

export function getRequestedTherapist(booking) {
  return Number(booking?.requested_person) === 1;
}

export function getRequestedRoom(booking) {
  return Number(booking?.requested_room) === 1;
}

export function isCalendarBookingCancelled(booking) {
  if (!booking || typeof booking !== 'object') return false;
  if (booking.is_cancelled === true) return true;
  const parent = String(booking.booking_status || '').toLowerCase().replace(/_/g, ' ');
  if (parent.includes('cancel')) return true;
  const st = booking.status;
  if (st === 0 || st === '0') return true;
  if (typeof st === 'string' && st.toLowerCase().includes('cancel')) return true;
  if (booking.canceled_at != null || booking.cancelled_at != null) return true;
  return false;
}

export function extractUsersFromResponse(body) {
  if (body == null) return [];
  if (Array.isArray(body)) return body;

  const deep = body.data?.data;
  if (deep) {
    if (Array.isArray(deep.users)) return deep.users;
    if (deep.list && Array.isArray(deep.list.users)) return deep.list.users;
    if (Array.isArray(deep.list)) return deep.list;
  }

  const d = body.data;
  if (Array.isArray(d)) return d;
  if (d && Array.isArray(d.users)) return d.users;
  if (d && Array.isArray(d.list)) return d.list;
  if (d?.list && Array.isArray(d.list.users)) return d.list.users;
  if (Array.isArray(body.users)) return body.users;
  return [];
}

function collectServicesFromList(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    if (Array.isArray(row.services)) {
      out.push(...row.services);
    } else if (Array.isArray(row.service)) {
      out.push(...row.service);
    } else if (row.service_list && Array.isArray(row.service_list)) {
      out.push(...row.service_list);
    } else if (row.id != null && (row.name || row.title || row.service_name)) {
      out.push(row);
    }
  }
  return out;
}

function asArray(maybe) {
  if (maybe == null) return null;
  if (Array.isArray(maybe)) return maybe;
  if (typeof maybe === 'object') {
    const vals = Object.values(maybe);
    if (vals.length && vals.every((v) => v && typeof v === 'object')) return vals;
  }
  return null;
}

function isLikelyServiceRow(x) {
  if (!x || typeof x !== 'object') return false;
  if (x.services || x.service || x.service_list) return false;
  return (x.id != null || x.service_id != null) && (x.name || x.title || x.service_name);
}

function deepExtractServices(body) {
  let best = [];
  const visit = (node, depth) => {
    if (depth > 16 || node == null) return;
    if (Array.isArray(node)) {
      if (node.length && typeof node[0] === 'object') {
        const first = node[0];
        if (first.services || first.service || first.service_list) {
          const flat = collectServicesFromList(node);
          if (flat.length > best.length) best = flat;
        } else if (isLikelyServiceRow(first)) {
          const rows = node.filter(isLikelyServiceRow);
          if (rows.length > best.length) best = rows;
        }
      }
      node.forEach((ch) => visit(ch, depth + 1));
      return;
    }
    if (typeof node === 'object') {
      Object.values(node).forEach((ch) => visit(ch, depth + 1));
    }
  };
  visit(body, 0);
  return best;
}

export function extractServicesFromResponse(body) {
  if (body == null) return [];

  if (Array.isArray(body)) {
    const first = body[0];
    if (first?.services || first?.service) return collectServicesFromList(body);
    if (first?.id != null || first?.service_id != null) return body;
  }

  const d = body.data;
  if (Array.isArray(d)) {
    const first = d[0];
    if (first?.services || first?.service || first?.service_list) {
      const flat = collectServicesFromList(d);
      if (flat.length) return flat;
    }
    if (first?.id != null || first?.service_id != null) return d;
  }

  const tryArrays = [
    asArray(body?.list),
    asArray(d?.list),
    asArray(d?.service_category),
    asArray(d?.services),
    asArray(d?.data?.list),
    asArray(body?.data?.list),
    asArray(body?.data?.data?.list),
    Array.isArray(d?.data) ? d.data : null,
  ].filter(Boolean);

  for (const raw of tryArrays) {
    if (!Array.isArray(raw) || raw.length === 0) continue;
    const first = raw[0];
    if (first && typeof first === 'object' && (first.services || first.service || first.service_list)) {
      const flat = collectServicesFromList(raw);
      if (flat.length) return flat;
    }
    if (first && typeof first === 'object' && (first.id != null || first.service_id != null)) {
      return raw;
    }
  }

  return deepExtractServices(body);
}

export function extractRoomsFromResponse(body) {
  if (body == null) return [];
  if (Array.isArray(body)) return body;

  const d = body.data;
  if (Array.isArray(d)) return d;

  const candidates = [
    d?.rooms, d?.list, d?.data?.rooms, d?.data?.list,
    body?.rooms, body?.list, body?.data?.rooms, body?.data?.list,
    body?.data?.data?.rooms, body?.data?.data?.list,
    asArray(d?.rooms), asArray(d?.list), asArray(d?.data?.list),
  ];

  for (const raw of candidates) {
    if (Array.isArray(raw) && raw.length) return raw;
  }

  if (d && typeof d === 'object' && !Array.isArray(d)) {
    for (const v of Object.values(d)) {
      if (Array.isArray(v) && v.length && typeof v[0] === 'object') return v;
    }
  }
  if (body && typeof body === 'object') {
    for (const v of Object.values(body)) {
      if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
        const a = v[0];
        if (a.room_name != null || a.name != null || a.room_id != null || a.id != null) return v;
      }
    }
  }

  return [];
}

export function resolveRoomIdForBooking(roomRow) {
  const r = roomRow;
  if (!r || typeof r !== 'object') return undefined;
  const coerce = (v) => {
    if (v == null || v === '') return undefined;
    if (typeof v === 'object') return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : v;
  };
  const nested = r.room || r.rooms;
  if (nested && typeof nested === 'object') {
    if (nested.id != null && nested.id !== '') return coerce(nested.id);
    if (nested.room_id != null && nested.room_id !== '') return coerce(nested.room_id);
  }
  if (r.master_room_id != null) return coerce(r.master_room_id);
  if (r.rooms_room_id != null) return coerce(r.rooms_room_id);
  if (r.rooms_id != null) return coerce(r.rooms_id);
  if (r.room_room_id != null) return coerce(r.room_room_id);
  if (r.room_id != null && r.room_id !== '') return coerce(r.room_id);
  const fromItems = Array.isArray(r.room_items) && r.room_items[0]?.room_id;
  if (fromItems != null && fromItems !== '') return coerce(fromItems);
  if (r.id != null && r.id !== '') return coerce(r.id);
  return undefined;
}

export function expandRoomsToBookableRows(rooms) {
  if (!Array.isArray(rooms)) return [];
  const out = [];
  for (const r of rooms) {
    const items = Array.isArray(r.items) ? r.items : [];
    if (items.length === 0) {
      const segId = resolveRoomIdForBooking(r) ?? r.room_id ?? r.id;
      if (segId == null) continue;
      out.push({ parent: r, bookableItem: null, segmentId: segId });
      continue;
    }
    for (const it of items) {
      const segId = it.item_id ?? it.id;
      if (segId == null) continue;
      out.push({ parent: r, bookableItem: it, segmentId: segId });
    }
  }
  return out;
}

export function resolveRoomItemTypeForBooking(roomContext) {
  const bookable = roomContext?.bookableItem;
  if (bookable?.item != null && String(bookable.item).trim() !== '') return String(bookable.item).trim();

  const r = roomContext?.parent ?? roomContext;
  if (!r || typeof r !== 'object') return '';
  const first = Array.isArray(r.items) && r.items[0];
  if (first?.item != null && String(first.item).trim() !== '') return String(first.item).trim();

  const nested = r.room || r.rooms;
  const candidates = [
    r.item_type, r.slug, r.type, r.room_type, r.bed_type,
    nested?.item_type, nested?.type, nested?.slug,
  ];
  for (const c of candidates) {
    if (c != null && String(c).trim() !== '') return String(c).trim();
  }
  return '';
}
