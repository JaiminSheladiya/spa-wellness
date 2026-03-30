import React, { memo, useMemo } from 'react';
import { useDroppable } from '@dnd-kit/core';

import { bookingStartMinutes, bookingEndMinutes } from '../../utils/timeUtils';
import BookingBlock from './BookingBlock';

const FEMALE_COLOR = '#EC4899';
const MALE_COLOR = '#3B82F6';

function getGenderColor(gender) {
  return gender === 'female' ? FEMALE_COLOR : MALE_COLOR;
}

function TherapistColumn({
  therapist,
  leftPx,
  widthPx,
  headerHeightPx,
  slotHeightPx,
  totalSlots,
  startMinutes,
  slotIntervalMinutes,
  bookings,
  visibleStartIndex,
  visibleEndIndex,
  pendingCreateSlot,
  onEmptySlotClick,
}) {
  const genderColor = getGenderColor(therapist?.gender);

  const visibleBookings = useMemo(() => {
    if (!Array.isArray(bookings) || bookings.length === 0) return [];
    const visibleStartMinutes = startMinutes + visibleStartIndex * slotIntervalMinutes;
    const visibleEndMinutes = startMinutes + (visibleEndIndex + 1) * slotIntervalMinutes;

    const normalized = bookings
      .map((b) => {
        const s = bookingStartMinutes(b);
        const e = bookingEndMinutes(b, s);
        return { booking: b, startMinutes: s, endMinutes: e };
      })
      .filter((x) => x.startMinutes != null && x.endMinutes != null && x.endMinutes > visibleStartMinutes && x.startMinutes < visibleEndMinutes)
      .sort((a, b) => a.startMinutes - b.startMinutes);

    return normalized;
  }, [bookings, startMinutes, slotIntervalMinutes, visibleStartIndex, visibleEndIndex]);

  return (
    <div
      style={{
        position: 'absolute',
        left: leftPx,
        top: 0,
        width: widthPx,
        height: headerHeightPx + totalSlots * slotHeightPx,
        borderRight: '1px solid #F3F4F6',
        background: '#fff',
      }}
    >
      <div
        style={{
          height: headerHeightPx,
          borderBottom: '1px solid #F3F4F6',
          padding: '6px 8px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 999,
            background: genderColor,
            flex: '0 0 auto',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11,
            fontWeight: 700,
            color: '#fff',
          }}
        >
          {therapist?.displayNumber != null ? therapist.displayNumber % 1000 : therapist?.id}
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1.2,
              color: '#111827',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {therapist?.name || 'Therapist'}
          </div>
          <div style={{ fontSize: 11, color: '#9CA3AF', lineHeight: 1.2 }}>
            {therapist?.genderLabel || (therapist?.gender === 'female' ? 'Female' : 'Male')}
          </div>
        </div>
      </div>
      {Array.from({ length: Math.max(0, visibleEndIndex - visibleStartIndex + 1) }, (_, i) => {
        const slotIndex = visibleStartIndex + i;
        const slotTop = headerHeightPx + slotIndex * slotHeightPx;
        return (
          <DroppableSlot
            key={`drop-${therapist?.id}-${slotIndex}`}
            therapistId={therapist?.id}
            therapistName={therapist?.name}
            slotIndex={slotIndex}
            slotTop={slotTop}
            slotHeightPx={slotHeightPx}
            startMinutes={startMinutes}
            slotIntervalMinutes={slotIntervalMinutes}
            onEmptySlotClick={onEmptySlotClick}
          />
        );
      })}
      {pendingCreateSlot && Number(pendingCreateSlot.therapistId) === Number(therapist.id) ? (
        <DraftInProgressBlock
          pendingCreateSlot={pendingCreateSlot}
          startMinutes={startMinutes}
          slotIntervalMinutes={slotIntervalMinutes}
          totalSlots={totalSlots}
          slotHeightPx={slotHeightPx}
          headerHeightPx={headerHeightPx}
        />
      ) : null}
      {visibleBookings.map(({ booking, startMinutes: s, endMinutes: e }) => {
        if (s == null || e == null) return null;
        const startSlotIndex = Math.floor((s - startMinutes) / slotIntervalMinutes);
        const endSlotIndex = Math.ceil((e - startMinutes) / slotIntervalMinutes);
        const clampedStart = Math.max(0, Math.min(totalSlots - 1, startSlotIndex));
        const clampedEnd = Math.max(clampedStart + 1, Math.min(totalSlots, endSlotIndex));

        const topPx = headerHeightPx + clampedStart * slotHeightPx;
        const heightPx = Math.max(slotHeightPx, (clampedEnd - clampedStart) * slotHeightPx);

        return (
          <div
            key={booking.id}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 2,
            }}
          >
            <div style={{ position: 'absolute', left: 0, top: topPx, right: 0, height: heightPx, pointerEvents: 'auto' }}>
              <BookingBlock booking={booking} topPx={0} heightPx={heightPx} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default memo(TherapistColumn);

function DraftInProgressBlock({
  pendingCreateSlot,
  startMinutes,
  slotIntervalMinutes,
  totalSlots,
  slotHeightPx,
  headerHeightPx,
}) {
  const s = pendingCreateSlot.startMinutes;
  const dur = pendingCreateSlot.durationMinutes || 60;
  const e = s + dur;
  const startSlotIndex = Math.floor((s - startMinutes) / slotIntervalMinutes);
  const endSlotIndex = Math.ceil((e - startMinutes) / slotIntervalMinutes);
  const clampedStart = Math.max(0, Math.min(totalSlots - 1, startSlotIndex));
  const clampedEnd = Math.max(clampedStart + 1, Math.min(totalSlots, endSlotIndex));
  const topPx = (headerHeightPx || 0) + clampedStart * slotHeightPx;
  const heightPx = Math.max(slotHeightPx, (clampedEnd - clampedStart) * slotHeightPx);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        pointerEvents: 'none',
        zIndex: 4,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 4,
          right: 4,
          top: topPx,
          height: heightPx,
          background: 'rgba(234, 88, 12, 0.12)',
          border: '2px dashed #EA580C',
          borderRadius: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 4,
          fontSize: 10,
          fontWeight: 700,
          color: '#9A3412',
          lineHeight: 1.2,
          boxSizing: 'border-box',
        }}
      >
        Booking in progress
      </div>
    </div>
  );
}

function DroppableSlot({
  therapistId,
  therapistName,
  slotIndex,
  slotTop,
  slotHeightPx,
  startMinutes,
  slotIntervalMinutes,
  onEmptySlotClick,
}) {
  const slotStartMinutes = startMinutes + slotIndex * slotIntervalMinutes;
  const { setNodeRef } = useDroppable({
    id: `drop-${therapistId}-${slotIndex}`,
    data: { therapistId, slotIndex, slotStartMinutes },
  });

  return (
    <div
      ref={setNodeRef}
      role="presentation"
      onClick={() =>
        onEmptySlotClick?.({
          therapistId,
          therapistName,
          slotIndex,
          slotStartMinutes,
        })
      }
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: slotTop,
        height: slotHeightPx,
        zIndex: 1,
        cursor: 'pointer',
      }}
    />
  );
}

