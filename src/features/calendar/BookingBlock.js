import React, { memo, useMemo } from 'react';
import { Tooltip } from 'antd';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

import { useUIStore } from '../../store/useUIStore';
import {
  getBookingServiceTitle,
  formatBookingPhone,
  getBookingClientName,
  getBookingStatusColor,
  getBookingCardTextColor,
  hasBookingNotes,
  hasRoomAssigned,
  getSourceInitial,
  getStatusFooterMeta,
  getRequestedTherapist,
  getRequestedRoom,
  isCalendarBookingCancelled,
} from '../../utils/bookingUtils';

function FooterIcon({ children, title, bg, color = '#fff', border, size = 16 }) {
  return (
    <span
      title={title}
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: bg,
        color,
        border: border || 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size > 15 ? 9 : 8,
        fontWeight: 700,
        flexShrink: 0,
        lineHeight: 1,
      }}
    >
      {children}
    </span>
  );
}

function BookingBlock({ booking, topPx, heightPx }) {
  const setDrawerOpen = useUIStore((s) => s.setDrawerOpen);
  const setSelectedBookingId = useUIStore((s) => s.setSelectedBookingId);
  const setDrawerMode = useUIStore((s) => s.setDrawerMode);
  const setDrawerViewOnly = useUIStore((s) => s.setDrawerViewOnly);

  const cancelled = isCalendarBookingCancelled(booking);

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `booking-${booking?.id}`,
    data: { bookingId: booking?.id },
    disabled: cancelled,
  });

  const styleTransform = transform ? CSS.Translate.toString(transform) : undefined;

  const bg = getBookingStatusColor(booking);
  const textColor = getBookingCardTextColor();
  const serviceTitle = getBookingServiceTitle(booking);
  const phone = formatBookingPhone(booking);
  const customerName = getBookingClientName(booking);
  const statusMeta = getStatusFooterMeta(booking);
  const showReqT = getRequestedTherapist(booking);
  const showReqR = getRequestedRoom(booking);
  const sourceLetter = getSourceInitial(booking);
  const notes = hasBookingNotes(booking);
  const room = hasRoomAssigned(booking);

  const compact = heightPx < 52;
  const micro = heightPx < 30;

  const tooltipTitle = useMemo(() => {
    const lines = [
      serviceTitle,
      phone ? `Tel: ${phone}` : null,
      customerName,
      booking?.start_time && booking?.end_time ? `${booking.start_time} – ${booking.end_time}` : null,
      booking?.booking_status ? `Status: ${booking.booking_status}` : null,
    ].filter(Boolean);
    if (cancelled) lines.push('Cancelled');
    return lines.join('\n');
  }, [serviceTitle, phone, customerName, booking?.start_time, booking?.end_time, booking?.booking_status, cancelled]);

  return (
    <Tooltip title={tooltipTitle} mouseEnterDelay={0.4}>
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        onClick={(e) => {
          e.stopPropagation();
          if (booking?.id == null) return;
          setSelectedBookingId(booking.id);
          setDrawerMode('view');
          setDrawerViewOnly(cancelled);
          setDrawerOpen(true);
        }}
        style={{
          position: 'absolute',
          left: 4,
          right: 4,
          top: topPx,
          height: heightPx,
          borderRadius: 6,
          background: bg,
          color: textColor,
          padding: micro ? '2px 5px' : '5px 7px',
          boxSizing: 'border-box',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(15,23,42,0.06)',
          display: 'flex',
          flexDirection: 'column',
          cursor: cancelled ? 'default' : 'pointer',
          transform: styleTransform,
          opacity: isDragging ? 0.5 : cancelled ? 0.72 : 1,
          touchAction: 'none',
          border: '1px solid rgba(15,23,42,0.06)',
        }}
        role="button"
        tabIndex={0}
      >
        <div
          style={{
            fontSize: micro ? 9 : compact ? 10 : 11,
            fontWeight: 700,
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: micro ? 1 : 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            textDecoration: cancelled ? 'line-through' : undefined,
          }}
        >
          {serviceTitle}
        </div>
        {!micro && !compact && phone ? (
          <div
            style={{
              fontSize: 10,
              fontWeight: 600,
              marginTop: 3,
              opacity: 0.92,
              textDecoration: cancelled ? 'line-through' : undefined,
            }}
          >
            {phone}
          </div>
        ) : null}
        {!micro && (
          <div
            style={{
              fontSize: compact ? 9 : 10,
              fontWeight: 700,
              marginTop: compact ? 2 : 4,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              textDecoration: cancelled ? 'line-through' : undefined,
            }}
          >
            {customerName}
          </div>
        )}
        {!compact && !micro && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 3,
              alignItems: 'center',
              marginTop: 'auto',
              paddingTop: 4,
            }}
          >
            <FooterIcon title="Status" bg={statusMeta.bg} color={statusMeta.color}>
              {statusMeta.letter}
            </FooterIcon>
            {showReqT ? (
              <FooterIcon title="Requested therapist" bg="#B45309" color="#fff">
                ★
              </FooterIcon>
            ) : null}
            <FooterIcon title={booking?.source || 'Source'} bg="#D97706" color="#fff">
              {sourceLetter}
            </FooterIcon>
            {notes ? (
              <FooterIcon title="Notes" bg="transparent" color="#78350F" border="1.5px solid #92400E" size={16}>
                ≡
              </FooterIcon>
            ) : null}
            {room ? (
              <FooterIcon title={booking?.room_name || 'Room'} bg="transparent" color="#78350F" border="1.5px solid #92400E" size={16}>
                R
              </FooterIcon>
            ) : null}
            {showReqR ? (
              <FooterIcon title="Requested room" bg="#0369A1" color="#fff">
                ◇
              </FooterIcon>
            ) : null}
            {(booking?.isMembershipApplied === true || booking?.membership === 1) ? (
              <FooterIcon title="Membership" bg="#CA8A04" color="#fff">
                M
              </FooterIcon>
            ) : null}
          </div>
        )}
      </div>
    </Tooltip>
  );
}

export default memo(BookingBlock);
