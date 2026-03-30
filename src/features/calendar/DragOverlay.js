import React from 'react';

import {
  getBookingServiceTitle,
  formatBookingPhone,
  getBookingClientName,
  getBookingStatusColor,
  getBookingCardTextColor,
} from '../../utils/bookingUtils';
import { bookingStartMinutes, bookingEndMinutes, minutesToTime } from '../../utils/timeUtils';

export default function DragPreview({ booking }) {
  if (!booking) return null;
  const start = bookingStartMinutes(booking);
  const end = bookingEndMinutes(booking, start);
  const bg = getBookingStatusColor(booking);
  const fg = getBookingCardTextColor();
  const title = getBookingServiceTitle(booking);
  const phone = formatBookingPhone(booking);
  const name = getBookingClientName(booking);
  return (
    <div
      style={{
        width: 160,
        minHeight: 56,
        borderRadius: 6,
        background: bg,
        color: fg,
        padding: '6px 8px',
        boxSizing: 'border-box',
        boxShadow: '0 8px 24px rgba(15,23,42,0.15)',
        opacity: 0.9,
        border: '1px solid rgba(15,23,42,0.06)',
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
      {phone ? <div style={{ fontSize: 10, fontWeight: 600, marginTop: 4 }}>{phone}</div> : null}
      <div style={{ fontSize: 10, fontWeight: 700, marginTop: 4 }}>{name}</div>
      {start != null && end != null ? (
        <div style={{ fontSize: 9, opacity: 0.85, marginTop: 4 }}>
          {minutesToTime(start)} – {minutesToTime(end)}
        </div>
      ) : null}
    </div>
  );
}
