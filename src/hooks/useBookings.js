import { useEffect, useCallback, useRef } from "react";

import { bookingApi } from "../api/bookingApi";
import { useCalendarStore } from "../store/useCalendarStore";
import { useBookingStore } from "../store/useBookingStore";
import { useUIStore } from "../store/useUIStore";
import logger from "../utils/logger";

function normalizeBookingsArray(apiData) {
  const bookings = apiData?.data?.data?.list?.bookings;
  return Array.isArray(bookings) ? bookings : [];
}

function flattenBookingItems(bookings) {
  const flat = [];
  for (const booking of bookings) {
    const groups = booking?.booking_item || {};
    for (const customerKey of Object.keys(groups)) {
      const items = groups[customerKey];
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        const itemId = item?.id;
        if (itemId == null) continue;
        const parentCancelled = String(booking.status || '')
          .toLowerCase()
          .replace(/_/g, ' ')
          .includes('cancel');
        const itemCancelled =
          item?.canceled_at != null ||
          item?.cancelled_at != null ||
          Number(item.status) === 0 ||
          (typeof item.status === 'string' && String(item.status).toLowerCase().includes('cancel'));
        const is_cancelled = parentCancelled || itemCancelled;

        flat.push({
          id: itemId,
          booking_id: booking.id,
          booking_status: booking.status,
          is_cancelled,
          booking_created_at: booking.booking_created_at ?? booking.created_at,
          created_by_name: booking.created_by_name,
          updated_at: booking.updated_at,
          cancel_reason: booking.cancel_reason,
          cancel_remark: booking.cancel_remark,
          updated_by_name: booking.updated_by_name,
          canceled_at:
            item.canceled_at ??
            item.cancelled_at ??
            booking.canceled_at ??
            booking.cancelled_at,
          canceled_by_name:
            item.canceled_by_name ??
            item.cancelled_by_name ??
            booking.canceled_by_name ??
            booking.cancelled_by_name,
          booking_customer_name: booking.customer_name,
          booking_user_id: booking.user_id,
          booking_type_id: booking.booking_type_id,
          outlet_id: booking.outlet_id,
          company_id: booking.company_id,
          currency: booking.currency || "SGD",
          source: booking.source,
          membership: booking.membership,
          note: booking.note,
          notes: booking.notes,
          sales_note: booking.sales_note,
          mobile_number: booking.mobile_number,
          panel: booking.panel,
          service_date: booking.service_date,
          therapist_id: item.therapist_id,
          therapist: item.therapist,
          service: item.service,
          service_id: item.service_id,
          status: item.status,
          start_time: item.start_time,
          end_time: item.end_time,
          service_at: item.service_at,
          duration: item.duration,
          totalDuration: item.totalDuration,
          customer_name: item.customer_name || customerKey,
          requested_person: item.requested_person,
          requested_room: item.requested_room,
          room_name: item?.room_items?.[0]?.room_name || null,
          room_id: item?.room_items?.[0]?.room_id || null,
          primary: item.primary,
          item_number: item.item_number,
          parent_booking_item_id: item.parent_booking_item_id,
          cross_day_booking_item: item.cross_day_booking_item,
          isMemberRateApplied: item.isMemberRateApplied,
          isMembershipApplied: item.isMembershipApplied,
          price: item.price,
          quantity: item.quantity,
          service_request: item.service_request,
        });
      }
    }
  }
  return flat;
}

export default function useBookings() {
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const setBookings = useBookingStore((s) => s.setBookings);
  const setGlobalLoading = useUIStore((s) => s.setGlobalLoading);
  const inFlightRef = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setGlobalLoading(true);
    try {
      const dateStr = selectedDate?.format
        ? selectedDate.format("DD-MM-YYYY")
        : null;
      const daterange = dateStr ? `${dateStr} / ${dateStr}` : undefined;
      const res = await bookingApi.getBookings({
        pagination: 1,
        daterange,
        outlet: 1,
        panel: "outlet",
        view_type: "calendar",
      });
      const bookings = normalizeBookingsArray(res);
      const normalized = flattenBookingItems(bookings);
      setBookings(normalized);
    } catch (error) {
      logger.error("BOOKINGS_FETCH_FAILED", error);
      throw error;
    } finally {
      setGlobalLoading(false);
      inFlightRef.current = false;
    }
  }, [selectedDate, setBookings, setGlobalLoading]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { refresh };
}
