import React, { useEffect, useMemo, useState } from 'react';
import { Avatar, Button, Calendar, Input, Popover, Select } from 'antd';
import {
  CalendarOutlined,
  DownOutlined,
  LeftOutlined,
  RightOutlined,
  SearchOutlined,
  SlidersOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import CalendarBoard from '../features/calendar/CalendarBoard';
import CalendarFilterPanel from '../features/calendar/CalendarFilterPanel';
import BookingDrawer from '../features/bookings/BookingDrawer';
import useBookings from '../hooks/useBookings';
import { useCalendarStore } from '../store/useCalendarStore';
import { therapistApi } from '../api/therapistApi';
import { extractTherapistsFromResponse, mapTherapistForCalendar } from '../utils/therapistUtils';

const OUTLET_LABELS = { 1: 'Liat Towers', 2: 'Clarke Quay' };

export default function CalendarPage() {
  const { refresh } = useBookings();
  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const setSelectedDate = useCalendarStore((s) => s.setSelectedDate);
  const setVisibleTherapists = useCalendarStore((s) => s.setVisibleTherapists);
  const setBookingOutletContext = useCalendarStore((s) => s.setBookingOutletContext);
  const visibleTherapists = useCalendarStore((s) => s.visibleTherapists);
  const filters = useCalendarStore((s) => s.filters);
  const setFilters = useCalendarStore((s) => s.setFilters);
  const resetCalendarFilters = useCalendarStore((s) => s.resetCalendarFilters);
  const displayIntervalMinutes = useCalendarStore((s) => s.displayIntervalMinutes);
  const setDisplayIntervalMinutes = useCalendarStore((s) => s.setDisplayIntervalMinutes);
  const [loadingTherapists, setLoadingTherapists] = useState(false);
  const [outletId, setOutletId] = useState(1);
  const [outletTypeId] = useState(2);
  const [customerSearch, setCustomerSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [calendarPopoverOpen, setCalendarPopoverOpen] = useState(false);

  const selectedDayjs = useMemo(() => {
    const s = selectedDate;
    if (dayjs.isDayjs(s) && s.isValid()) return s;
    if (s == null || s === '') return dayjs();
    const d = dayjs(s);
    return d.isValid() ? d : dayjs();
  }, [selectedDate]);

  useEffect(() => {
    const fetchTherapists = async () => {
      setLoadingTherapists(true);
      try {
        const dateStr = selectedDayjs.format('DD-MM-YYYY');
        const serviceAt = `${dateStr} 09:00:00`;
        const raw = await therapistApi.getTherapists({
          availability: 1,
          outlet: outletId,
          service_at: serviceAt,
          services: filters?.service_id || 1,
          status: 1,
          pagination: 0,
          panel: 'outlet',
          outlet_type: outletTypeId,
          leave: 0,
        });
        const list = extractTherapistsFromResponse(raw);
        const mapped = (Array.isArray(list) ? list : []).map((t, i) => mapTherapistForCalendar(t, i));
        setVisibleTherapists(mapped);
      } catch {
        setVisibleTherapists([]);
      } finally {
        setLoadingTherapists(false);
      }
    };
    fetchTherapists();
  }, [filters?.service_id, outletId, outletTypeId, selectedDayjs, setVisibleTherapists]);

  useEffect(() => {
    setBookingOutletContext({
      outletId,
      outletTypeId,
      label: OUTLET_LABELS[outletId] || `Outlet ${outletId}`,
    });
  }, [outletId, outletTypeId, setBookingOutletContext]);

  return (
    <div style={{ minHeight: '100vh', background: '#F5F5F5' }}>
      <div
        style={{
          height: 52,
          background: '#2C1308',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          padding: '0 18px',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ fontSize: 34, lineHeight: '34px', fontWeight: 700, letterSpacing: 0.2 }}>Logo</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 14 }}>
          <span style={{ color: '#F3C06B', fontWeight: 700 }}>Home</span>
          <span>Therapists</span>
          <span>Sales</span>
          <span>Clients</span>
          <span>Transactions</span>
          <span>Reports</span>
          <Avatar size={22}>J</Avatar>
        </div>
      </div>

      <div className="calendar-page-toolbar">
        {/* Figma: borderless compact text + chevron (no box) */}
        <div className="calendar-header-selects">
          <Select
            value={outletId}
            onChange={setOutletId}
            variant="borderless"
            size="small"
            className="calendar-header-select-outlet"
            suffixIcon={<DownOutlined className="calendar-header-select-chevron" />}
            options={[{ value: 1, label: 'Liat Towers' }, { value: 2, label: 'Clarke Quay' }]}
            popupMatchSelectWidth={false}
          />
          <Select
            value={displayIntervalMinutes}
            onChange={setDisplayIntervalMinutes}
            variant="borderless"
            size="small"
            className="calendar-header-select-display"
            suffixIcon={<DownOutlined className="calendar-header-select-chevron" />}
            options={[
              { value: 15, label: 'Display : 15 Min' },
              { value: 30, label: 'Display : 30 Min' },
              { value: 60, label: 'Display : 60 Min' },
            ]}
            popupMatchSelectWidth={false}
          />
        </div>

        <div className="calendar-header-right">
          <Input
            allowClear
            placeholder="Search Sales by phone/name"
            prefix={<SearchOutlined className="calendar-header-search-icon" />}
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            className="calendar-header-search"
          />
          {loadingTherapists ? (
            <span className="calendar-header-loading">Loading…</span>
          ) : null}
          <Popover
            content={
              <CalendarFilterPanel
                filters={filters}
                setFilters={setFilters}
                onReset={() => {
                  resetCalendarFilters();
                }}
                therapists={visibleTherapists}
              />
            }
            trigger="click"
            placement="bottomRight"
            open={filterOpen}
            onOpenChange={setFilterOpen}
            overlayInnerStyle={{ padding: 16 }}
          >
            <Button type="default" className="calendar-header-filter-btn" icon={<SlidersOutlined />} iconPosition="end">
              Filter
            </Button>
          </Popover>
          <div className="calendar-header-date-strip">
            <span
              role="button"
              tabIndex={0}
              className="calendar-header-date-today"
              onClick={() => setSelectedDate(dayjs())}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedDate(dayjs());
                }
              }}
            >
              Today
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Button
                type="text"
                size="small"
                className="calendar-header-nav-btn"
                icon={<LeftOutlined />}
                onClick={() =>
                  setSelectedDate((d) => {
                    const base = dayjs.isDayjs(d) && d.isValid() ? d : dayjs(d);
                    return base.subtract(1, 'day');
                  })
                }
                aria-label="Previous day"
              />
              <span className="calendar-header-date-label">{selectedDayjs.format('ddd, MMM D')}</span>
              <Button
                type="text"
                size="small"
                className="calendar-header-nav-btn"
                icon={<RightOutlined />}
                onClick={() =>
                  setSelectedDate((d) => {
                    const base = dayjs.isDayjs(d) && d.isValid() ? d : dayjs(d);
                    return base.add(1, 'day');
                  })
                }
                aria-label="Next day"
              />
            </div>
            <span
              style={{
                width: 1,
                alignSelf: 'stretch',
                minHeight: 18,
                background: '#D1D5DB',
                flexShrink: 0,
              }}
              aria-hidden
            />
            <Popover
              trigger="click"
              placement="bottomRight"
              open={calendarPopoverOpen}
              onOpenChange={setCalendarPopoverOpen}
              content={
                <div style={{ width: 288 }}>
                  <Calendar
                    fullscreen={false}
                    value={selectedDayjs}
                    onSelect={(d) => {
                      if (d && d.isValid()) {
                        setSelectedDate(d);
                        setCalendarPopoverOpen(false);
                      }
                    }}
                  />
                </div>
              }
            >
              <Button
                type="text"
                className="calendar-header-cal-btn"
                icon={<CalendarOutlined />}
                aria-label="Open calendar"
              />
            </Popover>
          </div>
        </div>
      </div>

      <div style={{ padding: '8px 12px' }}>
        <CalendarBoard height="calc(100vh - 168px)" customerSearch={customerSearch} />
      </div>
      <BookingDrawer onBookingsChanged={refresh} />
    </div>
  );
}
