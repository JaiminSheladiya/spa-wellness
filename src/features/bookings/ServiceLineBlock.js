import React from 'react';
import { Tooltip } from 'antd';
import {
  CheckCircleFilled,
  DeleteOutlined,
  InfoCircleOutlined,
  StarFilled,
} from '@ant-design/icons';

import { getBookingServiceTitle } from '../../utils/bookingUtils';

const ORANGE = '#EA580C';
const MUTED = '#6B7280';
const LABEL = '#9CA3AF';

function therapistBadgeFromRow(row) {
  const pager = row?.therapist_pager_number;
  if (pager != null && String(pager).trim() !== '') return String(pager).trim();
  const tid = row?.therapist_id;
  if (tid == null) return '—';
  const n = Number(tid);
  return Number.isFinite(n) ? String(n % 1000) : String(tid).slice(-2);
}

function roomLineFromRow(row) {
  const rooms = row?.room_items ?? row?.room_items_detail;
  if (Array.isArray(rooms) && rooms.length) {
    const names = rooms.map((r) => r.room_name).filter(Boolean);
    if (names.length) return names.join(', ');
  }
  return row?.room_name || '—';
}

function formatMoney(v, currency) {
  if (v == null || v === '') return null;
  const c = currency ? String(currency).toUpperCase() : '';
  return c ? `${c} ${v}` : String(v);
}

export function formatLineItemAt(row) {
  const t = row?.start_time;
  if (t == null || String(t).trim() === '') return null;
  const s = String(t).trim();
  // import dayjs lazily to avoid circular dep — use direct string parsing instead
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(min).padStart(2, '0')} ${suffix}`;
  }
  return s;
}

export default function ServiceLineBlock({ row, currency, fallbackAtFromBooking }) {
  const title = getBookingServiceTitle(row);
  const badge = therapistBadgeFromRow(row);
  const atFromItem = formatLineItemAt(row);
  const atDisplay = atFromItem ?? fallbackAtFromBooking ?? '—';
  const commission = row?.commission && typeof row.commission === 'object' ? row.commission : null;

  return (
    <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid #E5E7EB' }}>
      <div style={{ fontWeight: 500, fontSize: 16, color: '#111827', marginBottom: 10 }}>{title}</div>

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: LABEL, fontStyle: 'italic' }}>With:</span>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              background: row.therapist_gender === 'female' ? '#EC4899' : '#3B82F6',
              color: '#fff',
              fontSize: 7,
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {badge}
          </span>
          <span style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{row.therapist || '—'}</span>
          {row.therapist_gender ? (
            <span style={{ fontSize: 11, color: MUTED, textTransform: 'capitalize' }}>({row.therapist_gender})</span>
          ) : null}
        </div>

        {Number(row.requested_person) === 1 ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <CheckCircleFilled style={{ color: '#22C55E', fontSize: 14 }} />
              <StarFilled style={{ color: ORANGE, fontSize: 12 }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>Requested Therapist</span>
              <Tooltip title="Client asked for this therapist by name.">
                <InfoCircleOutlined style={{ color: LABEL, fontSize: 12 }} />
              </Tooltip>
            </div>
            <DeleteOutlined style={{ color: '#E5E7EB', fontSize: 14 }} />
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 3,
                border: '1.5px solid #D1D5DB',
                display: 'inline-block',
                flexShrink: 0,
              }}
              aria-hidden
            />
            <StarFilled style={{ color: 'black', fontSize: 12 }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#9CA3AF' }}>Requested Therapist</span>
            <Tooltip title="Client asked for this therapist by name.">
              <InfoCircleOutlined style={{ color: 'black', fontSize: 12 }} />
            </Tooltip>
          </div>
        )}
      </div>

      <div style={{ fontSize: 14, color: '#111827', marginBottom: 6 }}>
        <span style={{ fontStyle: 'italic', color: LABEL }}>For: </span>
        <span style={{ fontWeight: 500 }}>{row.duration ?? row.totalDuration ?? '—'} min</span>
        <span style={{ margin: '0 12px', color: '#E5E7EB' }}>|</span>
        <span style={{ fontStyle: 'italic', color: LABEL }}>At: </span>
        <span style={{ fontWeight: 500 }}>{atDisplay}</span>
      </div>

      {row.price != null ? (
        <div style={{ fontSize: 14, marginBottom: 6 }}>
          <span style={{ fontStyle: 'italic', color: LABEL }}>Price: </span>
          <span style={{ fontWeight: 600, color: '#111827' }}>
            {formatMoney(row.price, currency) || row.price}
            {row.quantity != null ? ` × ${row.quantity}` : ''}
          </span>
        </div>
      ) : null}

      {(row.memberRate != null || row.nonMemberRate != null) && (
        <div style={{ fontSize: 12, color: MUTED, marginBottom: 8 }}>
          {row.memberRate != null ? <span>Member rate: {row.memberRate}&nbsp;</span> : null}
          {row.nonMemberRate != null ? <span>Non-member: {row.nonMemberRate}</span> : null}
        </div>
      )}

      {commission && (commission.rate || commission.tier) ? (
        <div
          style={{
            fontSize: 12,
            color: '#374151',
            marginBottom: 8,
            padding: '8px 10px',
            background: '#F8FAFC',
            borderRadius: 6,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 2 }}>Commission</div>
          {commission.tier ? <div>{commission.tier}</div> : null}
          {commission.title ? <div style={{ color: MUTED, fontSize: 11 }}>{commission.title}</div> : null}
          {commission.rate != null ? <div>Rate: {commission.rate}</div> : null}
        </div>
      ) : null}

      <div style={{ fontSize: 14, marginBottom: 6 }}>
        <span style={{ fontStyle: 'italic', color: LABEL }}>Using: </span>
        <span style={{ fontWeight: 600, color: '#111827' }}>{roomLineFromRow(row)}</span>
      </div>

      <div style={{ fontSize: 14 }}>
        <span style={{ fontStyle: 'italic', color: LABEL }}>Select request(s) </span>
        <span style={{ fontWeight: 600, color: '#111827' }}>{row.service_request || '—'}</span>
      </div>
    </div>
  );
}
