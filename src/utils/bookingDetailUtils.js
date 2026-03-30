export function extractBookingDetailsData(apiBody) {
  const list = apiBody?.data?.data?.booking?.bookings;
  if (!Array.isArray(list) || !list[0]) return null;
  const header = list[0];
  return { header, bookingItemGroups: header.booking_item };
}

export function findItemInBookingDetails(bookingItemGroups, itemId) {
  if (!bookingItemGroups || itemId == null) return null;
  for (const key of Object.keys(bookingItemGroups)) {
    const arr = bookingItemGroups[key];
    if (!Array.isArray(arr)) continue;
    const found = arr.find((x) => Number(x?.id) === Number(itemId));
    if (found) return found;
  }
  return null;
}

export function flattenBookingItemList(bookingItemGroups) {
  if (!bookingItemGroups || typeof bookingItemGroups !== 'object') return [];
  const out = [];
  for (const key of Object.keys(bookingItemGroups)) {
    const arr = bookingItemGroups[key];
    if (!Array.isArray(arr)) continue;
    for (const row of arr) {
      if (row && row.id != null) out.push(row);
    }
  }
  return out.sort((a, b) => (Number(a.item_number) || 0) - (Number(b.item_number) || 0));
}

function canceledOnFromRow(row) {
  if (!row || typeof row !== 'object') return undefined;
  return row.canceled_at ?? row.cancelled_at;
}

function canceledByFromRow(row) {
  if (!row || typeof row !== 'object') return undefined;
  return row.canceled_by_name ?? row.cancelled_by_name ?? row.canceled_by ?? row.cancelled_by;
}

export function mergeCalendarRowWithBookingDetails(calendarRow, detailHeader, detailItem) {
  if (!calendarRow) return null;
  const merged = { ...calendarRow };

  if (detailHeader) {
    merged.note = detailHeader.note ?? merged.note;
    merged.notes = detailHeader.users_notes ?? merged.notes;
    if (detailHeader.users_notes && !merged.note) merged.note = detailHeader.users_notes;

    const u = detailHeader.user;
    if (u) {
      merged.mobile_number = u.contact_number ?? merged.mobile_number;
      merged.client_display_name = [u.name, u.last_name].filter(Boolean).join(' ').trim() || merged.customer_name;
      merged.user_email = u.email ?? merged.user_email;
      merged.user_membership = u.membership ?? merged.user_membership;
    }

    merged.booking_created_at = detailHeader.booking_created_at ?? merged.booking_created_at;
    merged.created_by_name = detailHeader.created_by_name ?? merged.created_by_name;
    merged.updated_at = detailHeader.updated_at ?? merged.updated_at;
    merged.updated_by_name = detailHeader.updated_by_name ?? merged.updated_by_name;
    merged.booking_status = detailHeader.status ?? merged.booking_status;
    merged.source = detailHeader.source ?? merged.source;
    merged.membership = detailHeader.membership ?? merged.membership;
    merged.currency = detailHeader.currency ?? merged.currency;

    merged.service_date = detailHeader.service_date ?? merged.service_date;
    merged.service_time = detailHeader.service_time ?? merged.service_time;
    merged.created_at_display = detailHeader.created_at ?? merged.created_at_display;

    merged.grand_total = detailHeader.grand_total ?? merged.grand_total;
    merged.sub_total = detailHeader.sub_total ?? merged.sub_total;
    merged.deposit = detailHeader.deposit ?? merged.deposit;
    merged.gst_amount = detailHeader.gst_amount ?? merged.gst_amount;
    merged.payment_type = detailHeader.payment_type ?? merged.payment_type;
    merged.payment_status_id = detailHeader.payment_status_id ?? merged.payment_status_id;

    const outlet = Array.isArray(detailHeader.outlet) ? detailHeader.outlet[0] : detailHeader.outlet;
    if (outlet?.name) merged.outlet_name = outlet.name;

    const bt = Array.isArray(detailHeader.bookingtype) ? detailHeader.bookingtype[0] : detailHeader.bookingtype;
    if (bt?.name) merged.booking_type_name = bt.name;

    const ot = Array.isArray(detailHeader.outlet_type) ? detailHeader.outlet_type[0] : detailHeader.outlet_type;
    if (ot?.name) merged.outlet_type_name = ot.name;

    const hCanceledAt = canceledOnFromRow(detailHeader);
    const hCanceledBy = canceledByFromRow(detailHeader);
    if (hCanceledAt != null && String(hCanceledAt).trim() !== '') merged.canceled_at = hCanceledAt;
    if (hCanceledBy != null && String(hCanceledBy).trim() !== '') merged.canceled_by_name = hCanceledBy;
  }

  if (detailItem) {
    merged.service = detailItem.service ?? merged.service;
    merged.service_id = detailItem.service_id ?? merged.service_id;
    merged.duration = detailItem.duration ?? merged.duration;
    merged.totalDuration = detailItem.totalDuration ?? merged.totalDuration;
    merged.requested_person = detailItem.requested_person ?? merged.requested_person;
    merged.requested_room = detailItem.requested_room ?? merged.requested_room;
    merged.room_name = detailItem.room_items?.[0]?.room_name ?? detailItem.room_name ?? merged.room_name;
    merged.room_id = detailItem.room_items?.[0]?.room_id ?? detailItem.room_id ?? merged.room_id;
    merged.room_items_detail = Array.isArray(detailItem.room_items) ? detailItem.room_items : merged.room_items_detail;

    merged.service_request = detailItem.service_request ?? merged.service_request;
    merged.price = detailItem.price ?? merged.price;
    merged.quantity = detailItem.quantity ?? merged.quantity;
    merged.customer_name = detailItem.customer_name ?? merged.customer_name;

    merged.therapist = detailItem.therapist ?? merged.therapist;
    merged.therapist_id = detailItem.therapist_id ?? merged.therapist_id;
    merged.therapist_pager_number = detailItem.therapist_pager_number ?? merged.therapist_pager_number;
    merged.therapist_gender = detailItem.therapist_gender ?? merged.therapist_gender;

    merged.start_time = detailItem.start_time ?? merged.start_time;
    merged.end_time = detailItem.end_time ?? merged.end_time;
    merged.service_at = detailItem.service_at ?? merged.service_at;

    merged.memberRate = detailItem.memberRate ?? merged.memberRate;
    merged.nonMemberRate = detailItem.nonMemberRate ?? merged.nonMemberRate;
    merged.commission = detailItem.commission ?? merged.commission;
    merged.item_number = detailItem.item_number ?? merged.item_number;
    merged.isMembershipApplied = detailItem.isMembershipApplied ?? merged.isMembershipApplied;
    merged.isMemberRateApplied = detailItem.isMemberRateApplied ?? merged.isMemberRateApplied;

    const iCanceledAt = canceledOnFromRow(detailItem);
    const iCanceledBy = canceledByFromRow(detailItem);
    if (iCanceledAt != null && String(iCanceledAt).trim() !== '') merged.canceled_at = iCanceledAt;
    if (iCanceledBy != null && String(iCanceledBy).trim() !== '') merged.canceled_by_name = iCanceledBy;
  }

  return merged;
}
