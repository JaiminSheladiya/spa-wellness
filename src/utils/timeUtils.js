import dayjs from 'dayjs';

export function timeToMinutes(timeStr) {
  const t = String(timeStr || '');
  const match = t.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
  return hh * 60 + mm;
}

export function minutesToTime(minutes) {
  const m = Number(minutes);
  if (Number.isNaN(m)) return '';
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function snapMinutesToInterval(minutes, intervalMinutes = 15) {
  const m = Number(minutes);
  if (Number.isNaN(m)) return null;
  const i = Number(intervalMinutes);
  if (!Number.isFinite(i) || i <= 0) return null;
  return Math.round(m / i) * i;
}

/**
 * Outlet-style datetimes are often naive wall-clock strings, e.g. "2026-03-28 10:00:00".
 * Parsing those with Date/dayjs is implementation-dependent and can shift by an hour.
 * For strings without a timezone suffix, use the literal hour:minute from the string.
 * For ISO strings with Z or ±offset, use dayjs so UTC is converted to local display time.
 */
function extractTimeFromServiceAt(serviceAt) {
  if (!serviceAt || typeof serviceAt !== 'string') return null;
  const s = serviceAt.trim();
  const hasExplicitTz = /Z$|[+-]\d{2}:?\d{2}$/i.test(s);
  if (!hasExplicitTz) {
    const naiveMatch = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (naiveMatch) {
      const hh = Number(naiveMatch[2]);
      const mm = Number(naiveMatch[3]);
      if (!Number.isNaN(hh) && !Number.isNaN(mm)) return hh * 60 + mm;
    }
  }
  const d = dayjs(s);
  if (!d.isValid()) return null;
  return d.hour() * 60 + d.minute();
}

export function bookingStartMinutes(booking) {
  if (typeof booking?.start_time === 'string') {
    const fromStart = timeToMinutes(booking.start_time);
    if (fromStart != null) return fromStart;
  }
  const fromServiceAt = extractTimeFromServiceAt(booking?.service_at);
  if (fromServiceAt != null) return fromServiceAt;
  return null;
}

export function bookingEndMinutes(booking, startMin) {
  if (startMin == null) return null;
  const dur = Number(booking?.duration ?? booking?.totalDuration);
  const fromDuration = Number.isFinite(dur) && dur > 0 ? startMin + dur : null;

  if (typeof booking?.end_time === 'string') {
    const endMin = timeToMinutes(booking.end_time);
    if (endMin != null) {
      const span = endMin - startMin;
      if (Number.isFinite(dur) && dur > 0 && Math.abs(span - dur) > 15) {
        return fromDuration ?? endMin;
      }
      return endMin;
    }
  }
  return fromDuration;
}

export function getSlotIndex(minutes, startMinutes, intervalMinutes = 15) {
  if (minutes == null || startMinutes == null) return null;
  const i = Number(intervalMinutes);
  if (!Number.isFinite(i) || i <= 0) return null;
  return Math.floor((Number(minutes) - Number(startMinutes)) / i);
}

export function getBookingVisibleSlotRange(booking, startMinutes, slotIntervalMinutes = 15) {
  const s = bookingStartMinutes(booking);
  const e = bookingEndMinutes(booking, s);
  if (s == null || e == null) return null;
  if (e <= s) return null;

  const startSlotIndex = getSlotIndex(s, startMinutes, slotIntervalMinutes);
  const endSlotIndex = Math.ceil((e - Number(startMinutes)) / slotIntervalMinutes) - 1;

  return { startSlotIndex, endSlotIndex };
}

