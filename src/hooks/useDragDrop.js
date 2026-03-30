import { useCallback, useMemo, useState } from 'react';
import { notification } from 'antd';

import { bookingApi } from '../api/bookingApi';
import { useBookingStore } from '../store/useBookingStore';
import { isCalendarBookingCancelled } from '../utils/bookingUtils';
import { minutesToTime, bookingStartMinutes } from '../utils/timeUtils';
import { USER_ID_STORAGE_KEY } from '../api/authApi';
import logger from '../utils/logger';

export default function useDragDrop({ slotIntervalMinutes = 15 } = {}) {
  const bookingsMap = useBookingStore((s) => s.bookingsMap);
  const setBookings = useBookingStore((s) => s.setBookings);
  const updateBookingInStore = useBookingStore((s) => s.updateBooking);
  const [activeBookingId, setActiveBookingId] = useState(null);

  const activeBooking = useMemo(() => {
    if (activeBookingId == null) return null;
    return bookingsMap.get(activeBookingId) || null;
  }, [activeBookingId, bookingsMap]);

  const onDragStart = useCallback((event) => {
    const bookingId = event?.active?.data?.current?.bookingId;
    if (bookingId != null) setActiveBookingId(bookingId);
  }, []);

  const onDragCancel = useCallback(() => {
    setActiveBookingId(null);
  }, []);

  const onDragEnd = useCallback(
    async (event) => {
      const activeId = event?.active?.data?.current?.bookingId;
      const dropData = event?.over?.data?.current;
      setActiveBookingId(null);

      if (activeId == null || !dropData) return;

      const booking = bookingsMap.get(activeId);
      if (!booking || isCalendarBookingCancelled(booking)) return;

      const newStartMinutes = Number(dropData.slotStartMinutes);
      const newTherapistId = Number(dropData.therapistId);
      if (!Number.isFinite(newStartMinutes) || !Number.isFinite(newTherapistId)) return;

      const snappedStart = Math.round(newStartMinutes / slotIntervalMinutes) * slotIntervalMinutes;
      const duration = Number(booking.duration || booking.totalDuration || 60);
      const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 60;
      const newEndMinutes = snappedStart + safeDuration;
      const currentStart = bookingStartMinutes(booking);
      const sameTherapist = Number(booking.therapist_id) === newTherapistId;
      const sameStart = currentStart === snappedStart;
      if (sameTherapist && sameStart) return;

      const roomIdNum = Number(booking.room_id);
      if (!Number.isFinite(roomIdNum) || roomIdNum <= 0) {
        notification.warning({
          message: 'Cannot reschedule',
          description:
            'This booking has no room assigned. Open the booking, set a room, save, then try dragging again.',
        });
        return;
      }

      const startHHMM = minutesToTime(snappedStart);
      const endHHMM = minutesToTime(newEndMinutes);

      const optimistic = {
        ...booking,
        therapist_id: newTherapistId,
        start_time: `${startHHMM}:00`,
        end_time: `${endHHMM}:00`,
        service_at: `${booking.service_date} ${startHHMM}`,
      };
      updateBookingInStore(optimistic);

      try {
        const updatedBy =
          Number(localStorage.getItem(USER_ID_STORAGE_KEY)) ||
          booking.updated_by ||
          booking.created_by ||
          229061;
        const serviceId = Number(booking.service_id);

        const itemPayload = {
          id: booking.id,
          service: Number.isFinite(serviceId) ? serviceId : booking.service_id,
          customer_name: booking.customer_name,
          start_time: startHHMM,
          end_time: endHHMM,
          duration: safeDuration,
          therapist: newTherapistId,
          room_segments: [
            {
              room_id: roomIdNum,
              item_type: booking.room_name ?? '',
              meta_service: null,
              start_time: startHHMM,
              end_time: endHHMM,
              duration: safeDuration,
              priority: 1,
            },
          ],
          requested_person: booking.requested_person ?? 0,
          requested_room: booking.requested_room ?? 0,
          isMemberRateApplied: booking.isMemberRateApplied ?? false,
          isMembershipApplied: booking.isMembershipApplied ?? false,
          price: booking.price ?? '0.00',
          quantity: String(booking.quantity ?? 1),
          service_request: booking.service_request ?? '',
          commission: { tier: null, title: null, rate: '0.00' },
          primary: booking.primary ?? 1,
          item_number: booking.item_number ?? 1,
          parent_booking_item_id: booking.parent_booking_item_id ?? null,
          cross_day_booking_item: booking.cross_day_booking_item ?? null,
          start_date: booking.service_date,
          end_date: booking.service_date,
          is_calendar_expansion: booking.is_calendar_expansion ?? 0,
          guest_checkin_id: null,
          guest_checkin_name: null,
        };

        const form = new FormData();
        form.append('company', String(booking.company_id || 1));
        form.append('outlet', String(booking.outlet_id || 1));
        form.append('room_id', String(roomIdNum));
        form.append('items', JSON.stringify([itemPayload]));
        form.append('currency', booking.currency || 'SGD');
        form.append('source', booking.source || 'Walk-in');
        form.append('service_at', `${booking.service_date} ${startHHMM}`);
        form.append('customer', String(booking.booking_user_id));
        form.append('panel', 'outlet');
        form.append('updated_by', String(updatedBy));
        form.append('booking_type', String(booking.booking_type_id || 1));
        form.append('membership', String(booking.membership || 0));
        form.append('note', booking.note || '');

        await bookingApi.updateBooking(booking.booking_id, form);
        logger.info('DRAG_DROP_COMPLETED', {
          booking_id: booking.booking_id,
          item_id: booking.id,
          therapist_id: newTherapistId,
          start_time: startHHMM,
        });
      } catch (error) {
        const map = new Map(bookingsMap);
        map.set(booking.id, booking);
        setBookings(map);
        notification.error({
          message: 'Unable to reschedule booking',
          description: error?.response?.data?.message || error?.message || 'Update failed',
        });
        logger.error('DRAG_DROP_FAILED', error);
      }
    },
    [bookingsMap, setBookings, slotIntervalMinutes, updateBookingInStore]
  );

  return { activeBooking, onDragStart, onDragCancel, onDragEnd };
}
