import dayjs from 'dayjs';

export function buildCreateItemPayload(item, customerName, index) {
  const startTime = item.start_time?.format ? item.start_time.format('HH:mm') : String(item.start_time);
  const duration = Number(item.duration || 60);
  const endTime = dayjs(`2000-01-01 ${startTime}`, 'YYYY-MM-DD HH:mm').add(duration, 'minute').format('HH:mm');
  const roomName = String(item.room_name || '').trim() || 'room';
  const itemType = String(item.room_item_type || '').trim() || roomName;

  return {
    id: null,
    service: Number(item.service_id),
    customer_name: customerName,
    start_time: startTime,
    end_time: endTime,
    duration,
    therapist: Number(item.therapist_id),
    requested_person: item.requested_person ? 1 : 0,
    price: String(item.price || '0.00'),
    quantity: '1',
    service_request: item.service_request || '',
    commission: null,
    primary: 1,
    item_number: index + 1,
    room_segments: [
      {
        room_id: Number(item.room_id),
        item_type: itemType,
        meta_service: null,
        start_time: startTime,
        end_time: endTime,
        duration,
        priority: 1,
      },
    ],
  };
}

export function buildEditItemPayload(item, booking, customerName, index, serviceDate) {
  const startTime = item.start_time?.format ? item.start_time.format('HH:mm') : String(item.start_time);
  const duration = Number(item.duration || 60);
  const endTime = dayjs(`2000-01-01 ${startTime}`, 'YYYY-MM-DD HH:mm').add(duration, 'minute').format('HH:mm');
  const roomName = String(item.room_name || booking.room_name || '').trim() || 'room';
  const itemType = String(item.room_item_type || '').trim() || roomName;
  // New lines get id: null; sharing an id with an existing line causes the API to drop one.
  const rawLineId = item.item_id != null && String(item.item_id).trim() !== '' ? Number(item.item_id) : null;
  const itemId =
    rawLineId != null && !Number.isNaN(rawLineId) ? rawLineId : index === 0 ? Number(booking.id) : null;

  return {
    id: itemId,
    service: Number(item.service_id),
    customer_name: customerName,
    start_time: startTime,
    end_time: endTime,
    duration,
    therapist: Number(item.therapist_id),
    room_segments: [
      {
        room_id: Number(item.room_id),
        item_type: itemType,
        meta_service: null,
        start_time: startTime,
        end_time: endTime,
        duration,
        priority: 1,
      },
    ],
    requested_person: item.requested_person ? 1 : 0,
    requested_room: booking.requested_room ?? 0,
    isMemberRateApplied: booking.isMemberRateApplied ?? false,
    isMembershipApplied: booking.isMembershipApplied ?? false,
    price: String(item.price || booking.price || '0.00'),
    quantity: String(booking.quantity ?? 1),
    service_request: item.service_request ?? '',
    commission: { tier: null, title: null, rate: '0.00' },
    primary: 1,
    item_number: index + 1,
    parent_booking_item_id: booking.parent_booking_item_id ?? null,
    cross_day_booking_item: booking.cross_day_booking_item ?? null,
    start_date: serviceDate,
    end_date: serviceDate,
    is_calendar_expansion: booking.is_calendar_expansion ?? 0,
    guest_checkin_id: null,
    guest_checkin_name: null,
  };
}
