import React, { memo, useCallback, useMemo, useState } from 'react';
import { Button, Checkbox, Divider, Input, Radio, Space } from 'antd';
import { SearchOutlined } from '@ant-design/icons';

import {
  GENDER_GROUP_OPTIONS,
  RESOURCE_FILTER_OPTIONS,
  BOOKING_STATUS_FILTER_OPTIONS,
  therapistPassesGender,
} from '../../utils/calendarFilterUtils';

function StatusDot({ color }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: 999,
        background: color,
        marginRight: 6,
        verticalAlign: 'middle',
      }}
    />
  );
}

function CalendarFilterPanel({
  filters,
  setFilters,
  onReset,
  therapists = [],
}) {
  const [therapistSearch, setTherapistSearch] = useState('');

  const therapistsByGender = useMemo(
    () => therapists.filter((t) => therapistPassesGender(t, filters.genderGroup)),
    [therapists, filters.genderGroup]
  );

  const therapistListFiltered = useMemo(() => {
    const q = String(therapistSearch || '').trim().toLowerCase();
    if (!q) return therapistsByGender;
    return therapistsByGender.filter((t) => String(t.name || '').toLowerCase().includes(q));
  }, [therapistsByGender, therapistSearch]);

  const allTherapistIds = useMemo(() => therapistsByGender.map((t) => Number(t.id)), [therapistsByGender]);

  const { selectAllChecked, selectAllIndeterminate } = useMemo(() => {
    const allIds = allTherapistIds;
    const tids = filters.therapistIds;
    if (allIds.length === 0) return { selectAllChecked: false, selectAllIndeterminate: false };
    if (tids == null) return { selectAllChecked: true, selectAllIndeterminate: false };
    if (tids.length === 0) return { selectAllChecked: false, selectAllIndeterminate: false };
    const every = allIds.every((id) => tids.includes(id));
    if (every) return { selectAllChecked: true, selectAllIndeterminate: false };
    return { selectAllChecked: false, selectAllIndeterminate: true };
  }, [allTherapistIds, filters.therapistIds]);

  const toggleStatus = useCallback((id, checked) => {
    const cur = Array.isArray(filters.bookingStatusIds) ? [...filters.bookingStatusIds] : [];
    if (checked) {
      if (!cur.includes(id)) cur.push(id);
    } else {
      const i = cur.indexOf(id);
      if (i >= 0) cur.splice(i, 1);
    }
    setFilters({ bookingStatusIds: cur });
  }, [filters.bookingStatusIds, setFilters]);

  const toggleResource = useCallback((key, checked) => {
    const cur = Array.isArray(filters.resourceKeys) ? [...filters.resourceKeys] : [];
    if (checked) {
      if (!cur.includes(key)) cur.push(key);
    } else {
      const i = cur.indexOf(key);
      if (i >= 0) cur.splice(i, 1);
    }
    setFilters({ resourceKeys: cur });
  }, [filters.resourceKeys, setFilters]);

  const setTherapistChecked = useCallback((therapistId, checked) => {
    const id = Number(therapistId);
    if (filters.therapistIds == null) {
      if (!checked) setFilters({ therapistIds: allTherapistIds.filter((x) => x !== id) });
    } else {
      const next = checked
        ? [...filters.therapistIds, id].filter((x, i, a) => a.indexOf(x) === i)
        : filters.therapistIds.filter((x) => x !== id);
      setFilters({ therapistIds: next });
    }
  }, [filters.therapistIds, allTherapistIds, setFilters]);

  const isTherapistChecked = useCallback((therapistId) => {
    const id = Number(therapistId);
    if (filters.therapistIds == null) return true;
    return filters.therapistIds.includes(id);
  }, [filters.therapistIds]);

  const onToggleSelectAllTherapists = useCallback((checked) => {
    setFilters({ therapistIds: checked ? null : [] });
  }, [setFilters]);

  const leftCol = BOOKING_STATUS_FILTER_OPTIONS.slice(0, 5);
  const rightCol = BOOKING_STATUS_FILTER_OPTIONS.slice(5);

  return (
    <div style={{ width: 400, maxHeight: 'min(85vh, 720px)', overflowY: 'auto', padding: '4px 0' }}>
      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10, color: '#2C1308' }}>
        Show by group (Person who is on duty)
      </div>
      <Radio.Group
        value={filters.genderGroup || 'all'}
        onChange={(e) => setFilters({ genderGroup: e.target.value })}
        style={{ width: '100%' }}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          {GENDER_GROUP_OPTIONS.map((o) => (
            <Radio key={o.value} value={o.value} style={{ width: '100%', margin: 0 }}>
              {o.label}
            </Radio>
          ))}
        </Space>
      </Radio.Group>

      <Divider style={{ margin: '14px 0' }} />

      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, color: '#2C1308' }}>Resources</div>
      <Space direction="vertical" style={{ width: '100%' }}>
        {RESOURCE_FILTER_OPTIONS.map((r) => (
          <Checkbox
            key={r.key}
            checked={(filters.resourceKeys || []).includes(r.key)}
            onChange={(e) => toggleResource(r.key, e.target.checked)}
          >
            {r.label}
          </Checkbox>
        ))}
      </Space>

      <Divider style={{ margin: '14px 0' }} />

      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, color: '#2C1308' }}>Booking Status</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px' }}>
        {[...leftCol, ...rightCol].map((o) => (
          <Checkbox
            key={o.id}
            checked={(filters.bookingStatusIds || []).includes(o.id)}
            onChange={(e) => toggleStatus(o.id, e.target.checked)}
          >
            <StatusDot color={o.dotColor} />
            {o.label}
          </Checkbox>
        ))}
      </div>

      <Divider style={{ margin: '14px 0' }} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 13, color: '#2C1308' }}>Select Therapist</span>
        <Checkbox
          indeterminate={selectAllIndeterminate}
          checked={selectAllChecked}
          onChange={(e) => onToggleSelectAllTherapists(e.target.checked)}
        >
          Select All
        </Checkbox>
      </div>
      <Input
        allowClear
        placeholder="Search by therapist"
        prefix={<SearchOutlined style={{ color: '#9CA3AF' }} />}
        value={therapistSearch}
        onChange={(e) => setTherapistSearch(e.target.value)}
        style={{ marginBottom: 10 }}
      />
      <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #F3F4F6', borderRadius: 6, padding: '6px 8px' }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          {therapistListFiltered.map((t) => (
            <Checkbox
              key={t.id}
              checked={isTherapistChecked(t.id)}
              onChange={(e) => setTherapistChecked(t.id, e.target.checked)}
            >
              {t.name}
            </Checkbox>
          ))}
          {therapistListFiltered.length === 0 ? (
            <span style={{ fontSize: 12, color: '#9CA3AF' }}>No therapists</span>
          ) : null}
        </Space>
      </div>

      <div style={{ marginTop: 16, textAlign: 'center' }}>
        <Button type="link" onClick={onReset} style={{ color: '#B45309', padding: 0, height: 'auto' }}>
          Clear Filter (Return to Default)
        </Button>
      </div>
    </div>
  );
}

export default memo(CalendarFilterPanel);
