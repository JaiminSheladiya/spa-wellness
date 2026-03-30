import React, { useMemo } from 'react';
import { Button, Spin, Switch } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import { getBookingServiceTitle, isCalendarBookingCancelled } from '../../utils/bookingUtils';
import { bookingStartMinutes, timeToMinutes } from '../../utils/timeUtils';
import ServiceLineBlock, { formatLineItemAt } from './ServiceLineBlock';

dayjs.extend(customParseFormat);

const BRAND = '#2C1308';
const ORANGE = '#EA580C';
const MUTED = '#6B7280';
const LABEL = '#9CA3AF';

function initialsFromName(name) {
  const s = String(name || '').trim();
  if (!s) return '?';
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

function statusMeta(status) {
  const raw = String(status || '');
  const n = raw.toLowerCase().replace(/_/g, ' ').trim();
  if (!n) return { label: '—', dot: '#94A3B8' };
  if (n.includes('void')) return { label: 'Voided', dot: '#94A3B8' };
  if (n.includes('cancel')) return { label: 'Cancelled', dot: '#94A3B8' };
  if (n.includes('no-show') || n.includes('no show')) return { label: 'No-show', dot: '#7DD3FC' };
  if (n.includes('holding')) return { label: 'Holding', dot: '#FB923C' };
  if (n.includes('unconfirmed')) return { label: 'Unconfirmed', dot: '#FB923C' };
  // "checkout" contains "complete" so it must be checked first
  if (n.includes('checked out') || n.includes('check-out') || n === 'checkout') {
    return { label: 'Completed', dot: '#22C55E' };
  }
  if (n === 'completed' || (n.includes('complete') && !n.includes('incomplete'))) {
    return { label: 'Completed', dot: '#22C55E' };
  }
  if (n.includes('in progress') || n.includes('checked-in') || n === 'checked in' || (n.includes('check-in') && n.includes('progress'))) {
    return { label: 'Check-in (In Progress)', dot: '#F472B6' };
  }
  if (n.includes('confirmed')) return { label: 'Confirmed', dot: '#3B82F6' };
  return { label: raw || '—', dot: '#94A3B8' };
}

// Server allow-list is case-sensitive; these strings must match exactly.
const API_STATUS = {
  confirmed: 'Confirmed',
  checkInProgress: 'Check-in (In Progress)',
  completed: 'Completed',
};

function getPaymentStatusButtonConfig(displayLabel) {
  if (!displayLabel || displayLabel === '—') return { show: false };
  const key = String(displayLabel).trim().toLowerCase();
  if (key === 'holding' || key === 'unconfirmed') {
    return { show: true, text: 'Confirmed', nextStatus: API_STATUS.confirmed, disabled: false };
  }
  if (key === 'confirmed') {
    return { show: true, text: 'Check-in', nextStatus: API_STATUS.checkInProgress, disabled: false };
  }
  if (key === 'check-in (in progress)' || key === 'checked in') {
    return { show: true, text: 'Checkout', nextStatus: API_STATUS.completed, disabled: false };
  }
  if (key === 'checked out' || key === 'check-out') {
    return { show: true, text: 'Completed', nextStatus: API_STATUS.completed, disabled: false };
  }
  if (key === 'completed') {
    return { show: true, text: 'View sale', disabled: true, nextStatus: null };
  }
  return { show: false };
}

function formatServiceDate(serviceDateStr) {
  if (!serviceDateStr) return '—';
  const d = dayjs(String(serviceDateStr).trim(), ['DD-MM-YYYY', 'D/M/YYYY', 'YYYY-MM-DD'], true);
  if (d.isValid()) return d.format('ddd, MMM D');
  return String(serviceDateStr);
}

function formatAtDisplay(booking) {
  const st = booking?.service_time;
  if (st != null && String(st).trim() !== '') return String(st).trim();
  const start = bookingStartMinutes(booking);
  if (start == null) return '—';
  return dayjs().hour(Math.floor(start / 60)).minute(start % 60).second(0).format('h:mm A');
}

function formatMetaDateTime(val) {
  if (val == null || val === '') return null;
  const s = String(val).trim();
  let d = dayjs(s);
  if (d.isValid()) return d.format('ddd, MMM D [at] h:mm A');
  d = dayjs(s, ['DD-MM-YYYY HH:mm:ss', 'DD-MM-YYYY HH:mm', 'YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm'], true);
  if (d.isValid()) return d.format('ddd, MMM D [at] h:mm A');
  return s;
}

function formatMoney(v, currency) {
  if (v == null || v === '') return null;
  const c = currency ? String(currency).toUpperCase() : '';
  return c ? `${c} ${v}` : String(v);
}

function buildServiceRows(booking) {
  const items = booking?._all_line_items;
  if (Array.isArray(items) && items.length > 0) {
    return [...items].sort((a, b) => (Number(a.item_number) || 0) - (Number(b.item_number) || 0));
  }
  return [booking];
}

export default function BookingDetails({
  booking,
  loading,
  allowPaymentStatusActions = true,
  onAdvancePaymentStatus,
  paymentStatusSubmitting = false,
}) {
  const clientName = useMemo(
    () => booking?.client_display_name || booking?.customer_name || booking?.booking_customer_name || '—',
    [booking?.client_display_name, booking?.customer_name, booking?.booking_customer_name]
  );

  const membershipOn = useMemo(() => {
    const u = booking?.user_membership;
    if (u != null) return Number(u) === 1;
    return (
      Number(booking?.membership) === 1 ||
      booking?.isMembershipApplied === true ||
      Number(booking?.isMembershipApplied) === 1
    );
  }, [booking?.membership, booking?.isMembershipApplied, booking?.user_membership]);

  const serviceRows = useMemo(() => (booking ? buildServiceRows(booking) : []), [booking]);

  const headerAtFallback = useMemo(() => {
    if (!booking) return '—';
    const allLineItems = booking?._all_line_items;
    if (!Array.isArray(allLineItems) || allLineItems.length === 0) return formatAtDisplay(booking);

    const selectedId = booking?._selected_line_item_id ?? booking?.id;
    if (selectedId != null) {
      const byId = allLineItems.find((row) => row && row.id != null && Number(row.id) === Number(selectedId));
      if (byId) return formatLineItemAt(byId) ?? formatAtDisplay(booking);
    }

    const targetServiceId = booking?.service_id ?? booking?.service;
    const targetDuration = booking?.duration ?? booking?.totalDuration;
    if (targetServiceId != null || targetDuration != null) {
      const candidates = allLineItems.filter((row) => {
        const serviceIdOk = targetServiceId == null || Number(row?.service_id ?? row?.service) === Number(targetServiceId);
        const durationOk = targetDuration == null || Number(row?.duration ?? row?.totalDuration) === Number(targetDuration);
        return serviceIdOk && durationOk;
      });

      if (candidates.length > 0) {
        const mins = candidates
          .map((row) => ({ row, m: timeToMinutes(row?.start_time) }))
          .filter((x) => x.m != null && Number.isFinite(x.m));

        if (mins.length > 0) {
          const earliestMin = Math.min(...mins.map((x) => x.m));
          const chosen = mins.find((x) => x.m === earliestMin)?.row;
          return formatLineItemAt(chosen) ?? formatAtDisplay(booking);
        }
        return formatLineItemAt(candidates[0]) ?? formatAtDisplay(booking);
      }
    }

    const bookingTitle = getBookingServiceTitle(booking);
    if (bookingTitle && bookingTitle !== '—') {
      const byTitle = allLineItems.find((row) => getBookingServiceTitle(row) === bookingTitle);
      if (byTitle) return formatLineItemAt(byTitle) ?? formatAtDisplay(booking);
    }

    const minsAll = allLineItems
      .map((row) => ({ row, m: timeToMinutes(row?.start_time) }))
      .filter((x) => x.m != null && Number.isFinite(x.m));

    if (minsAll.length > 0) {
      const earliestMin = Math.min(...minsAll.map((x) => x.m));
      const chosen = minsAll.find((x) => x.m === earliestMin)?.row;
      return formatLineItemAt(chosen) ?? formatAtDisplay(booking);
    }

    return formatAtDisplay(booking);
  }, [booking]);

  if (!booking) return null;

  const st = statusMeta(booking.booking_status);
  const paymentBtn = getPaymentStatusButtonConfig(st.label);
  const showPaymentBtn =
    paymentBtn.show &&
    allowPaymentStatusActions &&
    typeof onAdvancePaymentStatus === 'function' &&
    !isCalendarBookingCancelled(booking);

  return (
    <Spin spinning={!!loading} tip="Loading details…">
      <div style={{ padding: '0 4px 24px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            paddingBottom: 16,
            borderBottom: '1px solid #E5E7EB',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: st.dot, flexShrink: 0 }} />
            <span style={{ fontWeight: 600, fontSize: 15, color: '#111827' }}>{st.label}</span>
          </div>
          {showPaymentBtn ? (
            <Button
              type="primary"
              size="small"
              loading={paymentStatusSubmitting && !paymentBtn.disabled}
              disabled={!!paymentBtn.disabled}
              onClick={() => {
                if (!paymentBtn.disabled && paymentBtn.nextStatus) {
                  onAdvancePaymentStatus(paymentBtn.nextStatus);
                }
              }}
              style={{ background: BRAND, borderColor: BRAND, color: '#fff', fontWeight: 600, borderRadius: 6 }}
              styles={{ root: { color: '#fff' } }}
            >
              {paymentBtn.text}
            </Button>
          ) : null}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            marginBottom: 16,
            paddingBottom: 16,
            borderBottom: '1px solid #E5E7EB',
          }}
        >
          <div>
            <span style={{ fontSize: 12, color: LABEL, fontStyle: 'italic' }}>On </span>
            <span style={{ fontWeight: 500, color: '#111827' }}>{formatServiceDate(booking.service_date)}</span>
          </div>
          <div>
            <span style={{ fontSize: 12, color: LABEL, fontStyle: 'italic' }}>At </span>
            <span style={{ fontWeight: 500, color: '#111827' }}>{headerAtFallback}</span>
          </div>
        </div>

        {(booking.outlet_name || booking.booking_type_name || booking.outlet_type_name) && (
          <div
            style={{
              fontSize: 12,
              color: MUTED,
              marginBottom: 16,
              paddingBottom: 12,
              borderBottom: '1px solid #F3F4F6',
              lineHeight: 1.5,
            }}
          >
            {booking.outlet_name ? <div>Outlet: {booking.outlet_name}</div> : null}
            {booking.outlet_type_name ? <div>Type: {booking.outlet_type_name}</div> : null}
            {booking.booking_type_name ? <div>Booking type: {booking.booking_type_name}</div> : null}
          </div>
        )}

        <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 999,
                  background: ORANGE,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 500,
                  fontSize: 14,
                }}
              >
                {initialsFromName(clientName)}
              </div>
              {membershipOn ? (
                <span
                  style={{ position: 'absolute', top: -2, right: -2, fontSize: 12, lineHeight: 1 }}
                  title="Member"
                >
                  👑
                </span>
              ) : null}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: 15, color: '#111827', lineHeight: 1.3 }}>{clientName}</div>
              {booking.mobile_number ? (
                <div style={{ fontSize: 13, color: '#111827', marginTop: 4 }}>{booking.mobile_number}</div>
              ) : null}
              {booking.user_email ? (
                <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{booking.user_email}</div>
              ) : null}
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 16,
              paddingTop: 12,
              borderTop: '1px solid #F3F4F6',
            }}
          >
            <span style={{ fontSize: 13, color: '#374151' }}>Apply membership discount:</span>
            <Switch checked={membershipOn} disabled size="small" style={{ background: membershipOn ? ORANGE : undefined }} />
          </div>
        </div>

        {(booking.grand_total != null || booking.sub_total != null || booking.deposit != null || booking.payment_type) && (
          <div
            style={{
              marginBottom: 16,
              padding: '12px 14px',
              background: '#F9FAFB',
              borderRadius: 8,
              border: '1px solid #E5E7EB',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Payment</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, color: '#111827' }}>
              {booking.sub_total != null ? (
                <div>Subtotal: {formatMoney(booking.sub_total, booking.currency) || booking.sub_total}</div>
              ) : null}
              {booking.grand_total != null ? (
                <div style={{ fontWeight: 500 }}>
                  Total: {formatMoney(booking.grand_total, booking.currency) || booking.grand_total}
                </div>
              ) : null}
              {booking.deposit != null ? (
                <div>Deposit: {formatMoney(booking.deposit, booking.currency) || booking.deposit}</div>
              ) : null}
              {booking.gst_amount != null && booking.gst_amount !== '0.00' ? (
                <div>GST: {formatMoney(booking.gst_amount, booking.currency) || booking.gst_amount}</div>
              ) : null}
              {booking.payment_type ? (
                <div style={{ color: MUTED, marginTop: 4 }}>Payment: {booking.payment_type}</div>
              ) : null}
            </div>
          </div>
        )}

        {serviceRows.map((row, idx) => (
          <ServiceLineBlock
            key={row?.id != null ? `svc-${row.id}` : `svc-${idx}`}
            row={row}
            currency={booking.currency}
            fallbackAtFromBooking={headerAtFallback}
          />
        ))}

        {(booking.note || booking.notes || booking.sales_note) && (
          <div
            style={{
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: 8,
              padding: '12px 14px',
              marginBottom: 20,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: '#92400E', marginBottom: 6 }}>Notes</div>
            <div style={{ fontSize: 14, color: '#78350F', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
              {booking.note || booking.notes || booking.sales_note}
            </div>
          </div>
        )}

        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#111827', marginBottom: 10 }}>Booking details</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <MetaRow label="Booked on" value={formatMetaDateTime(booking.booking_created_at)} />
            <MetaRow label="Booked by" value={booking.created_by_name} />
            {booking.created_at_display ? <MetaRow label="Created" value={booking.created_at_display} /> : null}
            <MetaRow label="Canceled on" value={formatMetaDateTime(booking.canceled_at ?? booking.cancelled_at)} />
            <MetaRow
              label="Canceled by"
              value={booking.canceled_by_name ?? booking.cancelled_by_name ?? booking.canceled_by ?? booking.cancelled_by}
            />
            <MetaRow label="Source" value={booking.source ? booking.source.replace(/^by\s+/i, '') : ''} isSource />
            {booking.updated_by_name ? <MetaRow label="Last updated by" value={booking.updated_by_name} /> : null}
          </div>
        </div>
      </div>
    </Spin>
  );
}

function MetaRow({ label, value, isSource }) {
  const display =
    value != null && String(value).trim() !== ''
      ? isSource
        ? `By ${String(value).replace(/^by\s+/i, '')}`
        : value
      : '—';
  return (
    <div style={{ fontSize: 13, lineHeight: 1.45 }}>
      <span style={{ color: MUTED }}>{label}: </span>
      <span style={{ color: '#374151' }}>{display}</span>
    </div>
  );
}
