import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Switch,
  TimePicker,
  Tooltip,
  notification,
} from 'antd';
import {
  CheckCircleFilled,
  DeleteOutlined,
  DownOutlined,
  InfoCircleOutlined,
  PlusCircleOutlined,
  StarFilled,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import axiosInstance from '../../api/axiosInstance';
import logger from '../../utils/logger';
import {
  expandRoomsToBookableRows,
  extractRoomsFromResponse,
  extractServicesFromResponse,
  extractUsersFromResponse,
  resolveRoomItemTypeForBooking,
} from '../../utils/bookingUtils';
import { extractTherapistsFromResponse, mapTherapistForCalendar } from '../../utils/therapistUtils';
import ClientSearch from '../forms/ClientSearch';
import ServiceSelect from '../forms/ServiceSelect';
import TherapistSelect from '../forms/TherapistSelect';
import RoomSelect from '../forms/RoomSelect';
import { useCalendarStore } from '../../store/useCalendarStore';

const SOURCE_OPTIONS = [
  { value: 'WhatsApp', label: 'WhatsApp' },
  { value: 'Walk-in', label: 'Walk-in' },
  { value: 'By Phone', label: 'By Phone' },
];

/** Dial codes for contact_number (API requires +country format). */
const PHONE_COUNTRY_OPTIONS = [
  { value: '+65', label: 'SG +65' },
  { value: '+91', label: 'IN +91' },
  { value: '+1', label: 'US/CA +1' },
  { value: '+44', label: 'UK +44' },
  { value: '+60', label: 'MY +60' },
  { value: '+62', label: 'ID +62' },
  { value: '+66', label: 'TH +66' },
  { value: '+63', label: 'PH +63' },
  { value: '+84', label: 'VN +84' },
  { value: '+86', label: 'CN +86' },
  { value: '+61', label: 'AU +61' },
  { value: '+971', label: 'AE +971' },
];

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const ACCENT_ORANGE = '#E07B39';
const BROWN_CHECK = '#78350F';
const PINK_THERAPIST = '#EC4899';

const starCircleWrap = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 18,
  height: 18,
  borderRadius: '50%',
  border: '1.5px solid #D97706',
  background: '#FFFBEB',
};

/** Full calendar month for GET /users daterange (e.g. 01-03-2026 / 31-03-2026) */
function getMonthDaterangeForMonthKey(monthKey) {
  const d = dayjs(monthKey, 'YYYY-MM');
  const start = d.startOf('month').format('DD-MM-YYYY');
  const end = d.endOf('month').format('DD-MM-YYYY');
  return `${start} / ${end}`;
}

/** Local digits for display (e.g. last 8) — matches common SG-style lines */
function formatPhoneLocalDisplay(contact) {
  if (!contact) return '';
  const digits = String(contact).replace(/\D/g, '');
  if (digits.length >= 8) return digits.slice(-8);
  return digits;
}

function formatClientSince(user) {
  const raw = user?.created_at || user?.createdAt || user?.client_since;
  if (!raw) return null;
  const parsed = dayjs(raw);
  return parsed.isValid() ? parsed.format('MMMM YYYY') : null;
}

function getCustomerInitials(name) {
  if (!name || !String(name).trim()) return '?';
  return String(name)
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/** Avoid validating service lines until a customer is chosen (create flow). */
function ruleRequiredWhenCustomer(form, mode, message = 'Required') {
  return {
    validator: (_, value) => {
      if (mode === 'edit') {
        if (value === undefined || value === null || value === '') {
          return Promise.reject(new Error(message));
        }
        return Promise.resolve();
      }
      const cid = form.getFieldValue('customer_id');
      if (cid == null || cid === '') return Promise.resolve();
      if (value === undefined || value === null || value === '') {
        return Promise.reject(new Error(message));
      }
      return Promise.resolve();
    },
  };
}

function ruleRequiredTimeWhenCustomer(form, mode) {
  return {
    validator: (_, value) => {
      if (mode === 'edit') {
        if (!value) return Promise.reject(new Error('Required'));
        return Promise.resolve();
      }
      const cid = form.getFieldValue('customer_id');
      if (cid == null || cid === '') return Promise.resolve();
      if (!value) return Promise.reject(new Error('Required'));
      return Promise.resolve();
    },
  };
}

function ruleRequiredDurationWhenCustomer(form, mode) {
  return {
    validator: (_, value) => {
      if (mode === 'edit') {
        if (value == null || !Number.isFinite(Number(value))) {
          return Promise.reject(new Error('Required'));
        }
        return Promise.resolve();
      }
      const cid = form.getFieldValue('customer_id');
      if (cid == null || cid === '') return Promise.resolve();
      if (value == null || !Number.isFinite(Number(value))) {
        return Promise.reject(new Error('Required'));
      }
      return Promise.resolve();
    },
  };
}

/**
 * Form.Item child: search when empty; selected-customer card when customer_id set.
 */
function BookingCustomerField({
  value,
  onChange,
  customerOptions,
  loading,
  onCreateClick,
  resolvedCustomer,
  form,
}) {
  const handlePick = (id) => {
    onChange(id);
    const sel = customerOptions.find((x) => x.value === id || String(x.value) === String(id));
    if (sel?.user) form.setFieldValue('customer_name', sel.user?.name || '');
  };

  if (value == null || value === '') {
    return (
      <ClientSearch
        value={value}
        onChange={handlePick}
        options={customerOptions}
        loading={loading}
        onCreateClick={onCreateClick}
      />
    );
  }

  if (!resolvedCustomer) {
    return (
      <div style={{ padding: '12px 0', fontSize: 13, color: '#9CA3AF' }}>Loading customer…</div>
    );
  }

  const uid = resolvedCustomer.id ?? resolvedCustomer.user_id;
  const displayHash = uid != null ? `#${String(uid).slice(-4)}` : '';
  const phoneLocal = formatPhoneLocalDisplay(resolvedCustomer.contact_number);
  const since = formatClientSince(resolvedCustomer);

  return (
    <div
      className="booking-customer-card"
      style={{
        position: "relative",
        padding: "12px 14px 12px",
        background: "#fff",
        // borderLeft: `3px solid ${CUSTOMER_CARD_BLUE}`,
        // borderRight: `3px solid ${CUSTOMER_CARD_BLUE}`,
        borderBottom: "1px solid #E5E7EB",
        borderRadius: 0,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <Badge
          count={
            <span
              style={{ fontSize: 11, lineHeight: 1, display: "block" }}
              aria-hidden
            >
              👑
            </span>
          }
          offset={[-2, 2]}
          style={{ flexShrink: 0 }}
        >
          <Avatar
            size={48}
            style={{
              backgroundColor: ACCENT_ORANGE,
              fontWeight: 700,
              fontSize: 15,
              color: "#fff",
            }}
          >
            {getCustomerInitials(resolvedCustomer.name)}
          </Avatar>
        </Badge>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 8,
            }}
          >
            <div style={{ lineHeight: 1.35 }}>
              <span style={{ fontWeight: 700, fontSize: 15, color: "#111827" }}>
                {phoneLocal}
              </span>
              {displayHash ? (
                <span
                  style={{ fontWeight: 500, fontSize: 15, color: "#9CA3AF" }}
                >
                  {" "}
                  ({displayHash})
                </span>
              ) : null}
            </div>
            <Button
              type="text"
              size="small"
              icon={
                <DeleteOutlined style={{ color: "#9CA3AF", fontSize: 16 }} />
              }
              onClick={() => {
                onChange(undefined);
                form.setFieldValue("customer_name", "");
              }}
              aria-label="Remove customer"
              style={{ flexShrink: 0, marginTop: -4 }}
            />
          </div>
          <div
            style={{
              fontWeight: 700,
              fontSize: 15,
              color: "#111827",
              marginTop: 4,
            }}
          >
            {resolvedCustomer.name || "—"}
          </div>
          {since ? (
            <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 2 }}>
              Client since {since}
            </div>
          ) : null}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              // marginTop: 12,
              paddingTop: 5,
              // borderTop: '1px solid #F3F4F6',
            }}
          >
            <span
              style={{ fontSize: 13, color: "#9CA3AF", fontStyle: "italic" }}
            >
              Apply membership discount:
            </span>
            <Form.Item name="membership" valuePropName="checked" noStyle>
              <Switch size="small" />
            </Form.Item>
          </div>
        </div>
      </div>
    </div>
  );
}

function minutesToDayjs(mins) {
  const h = Math.floor(Number(mins) / 60) % 24;
  const m = Number(mins) % 60;
  return dayjs().hour(h).minute(m).second(0).millisecond(0);
}

export default function BookingForm({
  booking,
  mode = 'edit',
  onSubmit,
  submitting = false,
  selectedDate,
  createContext,
}) {
  const [form] = Form.useForm();
  const [customerForm] = Form.useForm();
  const bookingOutletId = useCalendarStore((s) => s.bookingOutletId);
  const bookingOutletTypeId = useCalendarStore((s) => s.bookingOutletTypeId);
  const bookingOutletLabel = useCalendarStore((s) => s.bookingOutletLabel);

  const initialServiceDate =
    booking?.service_date || (selectedDate?.format ? selectedDate.format('DD-MM-YYYY') : dayjs().format('DD-MM-YYYY'));

  const initialStart =
    booking?.start_time && mode === 'edit'
      ? dayjs(booking.start_time, 'HH:mm:ss')
      : createContext?.startMinutes != null
        ? minutesToDayjs(createContext.startMinutes)
        : dayjs('09:00', 'HH:mm');
  const initialDuration = booking?.duration || booking?.totalDuration || createContext?.durationMinutes || 60;

  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [therapists, setTherapists] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingTherapists, setLoadingTherapists] = useState(false);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  const serviceDate = Form.useWatch('service_date', form) || initialServiceDate;
  const itemsWatch = Form.useWatch('items', form);

  const customerOptions = useMemo(
    () =>
      customers.map((u) => {
        const id = u.id ?? u.user_id;
        const phone = u.contact_number || u.mobile || u.phone;
        return {
          value: id,
          label: `${u.name || ''}${phone ? ` (${phone})` : ''}`,
          user: u,
        };
      }),
    [customers]
  );
  const serviceOptions = useMemo(
    () =>
      services.map((s) => {
        const rawId = s.id ?? s.service_id;
        const value = rawId != null && String(rawId) !== '' ? Number(rawId) || rawId : rawId;
        const label = String(s.name || s.title || s.service_name || `Service ${rawId ?? ''}`).trim();
        return {
          value,
          label,
          service: s,
        };
      }),
    [services]
  );
  const therapistOptions = useMemo(() => {
    return therapists.map((t) => {
      const mapped = mapTherapistForCalendar(t, 0);
      const rawId = t.therapist_id ?? t.id;
      const value = rawId != null && String(rawId) !== '' ? Number(rawId) || rawId : rawId;
      return {
        value,
        label: mapped.name,
        gender: mapped.gender,
        displayNumber: mapped.displayNumber,
      };
    });
  }, [therapists]);
  const roomOptions = useMemo(() => {
    return expandRoomsToBookableRows(rooms).map(({ parent, bookableItem, segmentId }) => {
      const many = Array.isArray(parent.items) && parent.items.length > 1;
      const label = bookableItem
        ? many
          ? `${parent.room_name || ''} · ${bookableItem.item_name || ''}`.trim()
          : bookableItem.item_name || parent.room_name
        : parent.room_name || parent.name || `Slot ${segmentId}`;
      return {
        value: segmentId,
        label,
        /** `{ parent, bookableItem, segmentId }` — segmentId is `item_id` for create payload `room_segments[].room_id` */
        room: { parent, bookableItem, segmentId },
      };
    });
  }, [rooms]);

  const firstItemStart = itemsWatch?.[0]?.start_time;
  const firstServiceId = itemsWatch?.[0]?.service_id;
  const firstItemDuration = itemsWatch?.[0]?.duration;

  const selectedMonthKey = useMemo(
    () => (selectedDate?.format ? selectedDate.format('YYYY-MM') : dayjs().format('YYYY-MM')),
    [selectedDate]
  );

  const fetchCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      const daterange = getMonthDaterangeForMonthKey(selectedMonthKey);
      const params = {
        pagination: 0,
        daterange,
      };
      if (bookingOutletId) {
        params.panel = 'outlet';
        params.outlet = bookingOutletId;
      }
      const res = await axiosInstance.get('/users', { params });
      const list = extractUsersFromResponse(res?.data);
      setCustomers(Array.isArray(list) ? list : []);
    } catch {
      setCustomers([]);
    } finally {
      setLoadingCustomers(false);
    }
  }, [selectedMonthKey, bookingOutletId]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    const run = async () => {
      if (!bookingOutletId || !bookingOutletTypeId) return;
      setLoadingServices(true);
      try {
        const res = await axiosInstance.get('/service-category', {
          params: {
            outlet_type: bookingOutletTypeId,
            outlet: bookingOutletId,
            pagination: 0,
            panel: 'outlet',
          },
        });
        const list = extractServicesFromResponse(res?.data);
        setServices(Array.isArray(list) ? list : []);
      } catch {
        setServices([]);
      } finally {
        setLoadingServices(false);
      }
    };
    run();
  }, [bookingOutletId, bookingOutletTypeId]);

  useEffect(() => {
    const run = async () => {
      if (!bookingOutletId || !bookingOutletTypeId || !serviceDate) return;
      if (firstServiceId == null || firstServiceId === '') {
        setTherapists([]);
        setLoadingTherapists(false);
        return;
      }
      const start = firstItemStart?.format ? firstItemStart : dayjs('09:00', 'HH:mm');
      const hhmm = start.format('HH:mm:ss');
      setLoadingTherapists(true);
      try {
        const res = await axiosInstance.get('/therapists', {
          params: {
            availability: 1,
            outlet: bookingOutletId,
            service_at: `${serviceDate} ${hhmm}`,
            services: Number(firstServiceId) || firstServiceId,
            status: 1,
            pagination: 0,
            panel: 'outlet',
            outlet_type: bookingOutletTypeId,
            leave: 0,
          },
        });
        const list = extractTherapistsFromResponse(res?.data);
        setTherapists(Array.isArray(list) ? list : []);
      } catch {
        setTherapists([]);
      } finally {
        setLoadingTherapists(false);
      }
    };
    run();
  }, [bookingOutletId, bookingOutletTypeId, firstServiceId, serviceDate, firstItemStart]);

  useEffect(() => {
    const run = async () => {
      if (!bookingOutletId || !serviceDate || !firstItemDuration) return;
      setLoadingRooms(true);
      try {
        const res = await axiosInstance.get(`/room-bookings/outlet/${bookingOutletId}`, {
          params: { date: serviceDate, panel: 'outlet', duration: firstItemDuration },
        });
        const raw = res?.data;
        let list = extractRoomsFromResponse(raw);
        if (!Array.isArray(list) || list.length === 0) {
          list =
            raw?.data?.rooms ||
            raw?.data?.list ||
            (Array.isArray(raw?.data) ? raw.data : null) ||
            raw?.data?.data?.rooms ||
            raw?.data?.data?.list ||
            raw?.rooms ||
            raw?.list ||
            [];
        }
        setRooms(Array.isArray(list) ? list : []);
      } catch {
        setRooms([]);
      } finally {
        setLoadingRooms(false);
      }
    };
    run();
  }, [bookingOutletId, serviceDate, firstItemDuration]);

  useEffect(() => {
    if (mode !== 'create' || !selectedDate?.format) return;
    form.setFieldValue('service_date', selectedDate.format('DD-MM-YYYY'));
  }, [mode, selectedDate, form]);

  useEffect(() => {
    if (mode !== 'create' || !createContext) return;
    const sd = selectedDate?.format ? selectedDate.format('DD-MM-YYYY') : dayjs().format('DD-MM-YYYY');
    const start = minutesToDayjs(createContext.startMinutes);
    form.setFieldsValue({
      service_date: sd,
      items: [
        {
          service_id: undefined,
          therapist_id: createContext.therapistId,
          duration: createContext.durationMinutes || 60,
          start_time: start,
          requested_person: false,
          service_request: '',
          room_id: undefined,
          room_name: '',
          room_item_type: '',
          price: '0.00',
        },
      ],
      source: 'WhatsApp',
      membership: false,
      note: '',
    });
  }, [mode, createContext, selectedDate, form]);

  const createCustomer = async () => {
    try {
      const values = await customerForm.validateFields();
      setCreatingCustomer(true);
      const code = String(values.phone_country_code || '+65').trim();
      const localDigits = String(values.phone_local || '').replace(/\D/g, '');
      const contact_number = `${code.startsWith('+') ? code : `+${code}`}${localDigits}`;
      const createRes = await axiosInstance.post('/users/create', {
        name: values.name,
        lastname: values.lastname || '',
        email: values.email,
        contact_number,
        gender: values.gender,
        status: 1,
        membership: 0,
      });
      const newId =
        createRes?.data?.data?.id ??
        createRes?.data?.data?.user_id ??
        createRes?.data?.id;
      notification.success({ message: 'Customer created' });
      setCreateCustomerOpen(false);
      customerForm.resetFields();
      customerForm.setFieldsValue({ phone_country_code: '+65' });
      await fetchCustomers();
      if (newId != null) {
        form.setFieldValue('customer_id', newId);
        form.setFieldValue('customer_name', `${values.name || ''} ${values.lastname || ''}`.trim());
      }
    } catch (error) {
      if (error?.errorFields) return;
      logger.error('CREATE_CUSTOMER_FAILED', error);
      notification.error({
        message: 'Create customer failed',
        description: error?.response?.data?.message || error?.message || 'Unable to create customer',
      });
    } finally {
      setCreatingCustomer(false);
    }
  };

  const selectedCustomerId = Form.useWatch('customer_id', form);
  const selectedCustomer = useMemo(() => {
    const id = selectedCustomerId;
    if (id == null || id === '') return null;
    const fromList = customers.find(
      (u) =>
        u.id === id ||
        u.user_id === id ||
        String(u.id) === String(id) ||
        String(u.user_id) === String(id)
    );
    if (fromList) return fromList;
    if (mode === 'edit' && booking && String(booking.booking_user_id) === String(id)) {
      return {
        id: booking.booking_user_id,
        user_id: booking.booking_user_id,
        name: booking.customer_name || booking.booking_customer_name,
        contact_number: booking.mobile_number,
        created_at: booking.user_created_at,
      };
    }
    return null;
  }, [customers, selectedCustomerId, mode, booking]);

  const headerAtLabel = useMemo(() => {
    const st = itemsWatch?.[0]?.start_time;
    if (st?.format) return st.format('hh:mm A');
    return initialStart?.format ? initialStart.format('hh:mm A') : '';
  }, [itemsWatch, initialStart]);

  const hasSelectedCustomer =
    mode === 'edit' || (selectedCustomerId != null && selectedCustomerId !== '');

  return (
    <>
      <style>{`
        .booking-customer-card .ant-switch-checked {
          background-color: ${ACCENT_ORANGE} !important;
        }
        .booking-form-drawer .bf-source.ant-select .ant-select-selector,
        .booking-form-drawer .bf-room.ant-select .ant-select-selector {
          border: none !important;
          box-shadow: none !important;
          padding-left: 0 !important;
          background: transparent !important;
        }
        .booking-form-drawer .bf-notes.ant-input {
          border: none !important;
          border-bottom: 1px solid #E5E7EB !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          padding-left: 0 !important;
          resize: none;
        }
        .booking-form-drawer .bf-source.ant-select .ant-select-selector {
          border-bottom: 1px solid #E5E7EB !important;
          border-radius: 0 !important;
        }
      `}</style>
      <Form
        id="booking-form-drawer"
        className="booking-form-drawer"
        form={form}
        layout="vertical"
        onFinish={(values) => onSubmit?.(values)}
        initialValues={
          mode === 'edit' && booking
            ? {
                customer_id: booking?.booking_user_id || null,
                customer_name: booking?.customer_name || booking?.booking_customer_name || '',
                service_date: initialServiceDate,
                membership: Number(booking?.membership) === 1,
                source: booking?.source || 'WhatsApp',
                note: booking?.note || '',
                items: [
                  {
                    service_id: booking?.service_id || null,
                    therapist_id: booking?.therapist_id || null,
                    room_id: booking?.room_id || null,
                    room_name: booking?.room_name || '',
                    room_item_type: '',
                    duration: initialDuration,
                    start_time: initialStart,
                    requested_person: Number(booking?.requested_person) === 1,
                    service_request: booking?.service_request || '',
                    price: booking?.price || '0.00',
                  },
                ],
              }
            : {
                service_date: selectedDate?.format ? selectedDate.format('DD-MM-YYYY') : dayjs().format('DD-MM-YYYY'),
                source: 'WhatsApp',
                membership: false,
                note: '',
                items: [
                  {
                    start_time: dayjs('09:00', 'HH:mm'),
                    duration: 60,
                    requested_person: false,
                    service_request: '',
                    price: '0.00',
                  },
                ],
              }
        }
      >
        <div style={{ marginBottom: 16 , display: 'flex', alignItems: 'center',}}>
          <i style={{ fontSize: 12, color: '#9CA3AF'}}>Outlet : &nbsp;</i>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#111827' }}>{bookingOutletLabel}</div>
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
          <div style={{ display: 'flex', alignItems: 'center'}}>
            <i style={{ fontSize: 12, color: '#9CA3AF' }}>On : &nbsp;</i>
            <div style={{ fontWeight: 700, color: '#111827' }}>
              {(selectedDate || dayjs()).format('ddd, MMM D')}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center'}}>
            <i style={{ fontSize: 12, color: '#9CA3AF' }}>At : &nbsp;</i>
            <div style={{ fontWeight: 700, color: '#111827' }}>{headerAtLabel}</div>
          </div>
        </div>

        <Form.Item name="service_date" hidden>
          <Input />
        </Form.Item>

        <div style={{ marginBottom: 16}}>
          {/* <div style={{ fontWeight: 600, marginBottom: 8, color: '#111827' }}>Customer</div> */}
          <Form.Item
            name="customer_id"
            rules={[{ required: true, message: 'Select a customer' }]}
            style={{ marginBottom: 0 }}
          >
            <BookingCustomerField
              customerOptions={customerOptions}
              loading={loadingCustomers}
              onCreateClick={() => setCreateCustomerOpen(true)}
              resolvedCustomer={selectedCustomer}
              form={form}
            />
          </Form.Item>
          <Form.Item name="customer_name" hidden>
            <Input />
          </Form.Item>
        </div>

        <div style={{ display: hasSelectedCustomer ? 'block' : 'none' }}>
          <Form.List name="items">
            {(fields, { add, remove }) => {
              return (
                <div style={{ marginBottom: 8 }}>
                  {fields.map((field) => {
                    const tid = form.getFieldValue(['items', field.name, 'therapist_id']);
                    const topt = therapistOptions.find((o) => o.value === tid);
                    const therapistBadge =
                      topt?.displayNumber != null
                        ? String(topt.displayNumber % 1000)
                        : tid != null
                          ? String(tid).slice(-2)
                          : '—';

                    return (
                      <div
                        key={field.key}
                        style={{
                          // border: '1px solid #E5E7EB',
                          // borderLeft: `3px solid ${SERVICE_BLUE}`,
                          // borderRadius: 8,
                          // padding: '12px 12px 10px',
                          marginBottom: 12,
                          background: '#FFFFFF',
                          fontFamily:
                            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 10,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                            <Form.Item
                              name={[field.name, 'service_id']}
                              dependencies={['customer_id']}
                              rules={[ruleRequiredWhenCustomer(form, mode)]}
                              style={{ flex: 1, marginBottom: 0, minWidth: 0 }}
                            >
                              <ServiceSelect
                                options={serviceOptions}
                                loading={loadingServices}
                                variant="borderless"
                                style={{ width: '100%' }}
                                onChange={(id) => form.setFieldValue(['items', field.name, 'service_id'], id)}
                              />
                            </Form.Item>
                            <DownOutlined style={{ color: '#9CA3AF', fontSize: 12, flexShrink: 0 }} />
                          </div>
                          {fields.length > 1 ? (
                            <Button
                              type="text"
                              size="small"
                              icon={<DeleteOutlined style={{ color: '#9CA3AF' }} />}
                              onClick={() => remove(field.name)}
                              aria-label="Remove service line"
                            />
                          ) : null}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginBottom: 8,
                          }}
                        >
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 13, color: '#9CA3AF', fontStyle: 'italic' }}>With:</span>
                            <Avatar
                              size={24}
                              style={{
                                backgroundColor: PINK_THERAPIST,
                                fontSize: 11,
                                fontWeight: 600,
                                color: '#fff',
                                flexShrink: 0,
                              }}
                            >
                              {therapistBadge}
                            </Avatar>
                            <Form.Item
                              name={[field.name, 'therapist_id']}
                              dependencies={['customer_id']}
                              rules={[ruleRequiredWhenCustomer(form, mode)]}
                              style={{ marginBottom: 0, minWidth: 120, maxWidth: 220 }}
                            >
                              <TherapistSelect
                                options={therapistOptions}
                                loading={loadingTherapists}
                                variant="borderless"
                                style={{ width: '100%' }}
                                onChange={(id) => form.setFieldValue(['items', field.name, 'therapist_id'], id)}
                              />
                            </Form.Item>
                            <CheckCircleFilled
                              style={{ color: tid ? BROWN_CHECK : '#D1D5DB', fontSize: 16, flexShrink: 0 }}
                            />
                            <span style={starCircleWrap}>
                              <StarFilled style={{ fontSize: 10, color: '#D97706' }} />
                            </span>
                            <Form.Item
                              name={[field.name, 'requested_person']}
                              valuePropName="checked"
                              style={{ marginBottom: 0 }}
                            >
                              <Checkbox>
                                <span style={{ fontSize: 13, color: '#6B7280', fontStyle: 'italic' }}>
                                  Requested Therapist
                                </span>
                              </Checkbox>
                            </Form.Item>
                          </div>
                          <Tooltip title="Client asked for this therapist by name.">
                            <InfoCircleOutlined style={{ color: '#9CA3AF', fontSize: 14, cursor: 'help' }} />
                          </Tooltip>
                        </div>

                        <div style={{ fontSize: 14, marginBottom: 6, marginTop: 4 }}>
                          <span style={{ fontStyle: 'italic', color: '#9CA3AF' }}>For:</span>{' '}
                          <Form.Item
                            name={[field.name, 'duration']}
                            dependencies={['customer_id']}
                            rules={[ruleRequiredDurationWhenCustomer(form, mode)]}
                            noStyle
                          >
                            <InputNumber
                              min={15}
                              step={15}
                              size="small"
                              controls
                              style={{
                                width: 56,
                                border: 'none',
                                boxShadow: 'none',
                                background: 'transparent',
                              }}
                            />
                          </Form.Item>
                          <span style={{ fontWeight: 700, color: '#111827' }}> min</span>
                          <span style={{ marginLeft: 16, fontStyle: 'italic', color: '#9CA3AF' }}>At:</span>{' '}
                          <Form.Item
                            name={[field.name, 'start_time']}
                            dependencies={['customer_id']}
                            rules={[ruleRequiredTimeWhenCustomer(form, mode)]}
                            noStyle
                          >
                            <TimePicker
                              format="h:mm A"
                              minuteStep={15}
                              size="small"
                              variant="borderless"
                              suffixIcon={<DownOutlined style={{ fontSize: 11, color: '#9CA3AF' }} />}
                              style={{ marginLeft: 4 }}
                            />
                          </Form.Item>
                        </div>

                        <div style={{ fontSize: 14, marginBottom: 6, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontStyle: 'italic', color: '#9CA3AF' }}>Using:</span>
                          <Form.Item
                            name={[field.name, 'room_id']}
                            dependencies={['customer_id']}
                            rules={[ruleRequiredWhenCustomer(form, mode)]}
                            style={{ marginBottom: 0, flex: 1, minWidth: 140 }}
                          >
                            <RoomSelect
                              className="bf-room"
                              options={roomOptions}
                              loading={loadingRooms}
                              variant="borderless"
                              style={{ width: '100%' }}
                              onChange={(id) => {
                                form.setFieldValue(['items', field.name, 'room_id'], id);
                                const sel = roomOptions.find(
                                  (x) => x.value === id || String(x.value) === String(id)
                                );
                                const ctx = sel?.room;
                                const it = ctx?.bookableItem;
                                const parent = ctx?.parent;
                                const name =
                                  it?.item_name || parent?.room_name || parent?.name || '';
                                form.setFieldValue(['items', field.name, 'room_name'], name);
                                form.setFieldValue(
                                  ['items', field.name, 'room_item_type'],
                                  resolveRoomItemTypeForBooking(ctx) || ''
                                );
                              }}
                            />
                          </Form.Item>
                        </div>

                        <div style={{ fontSize: 14, marginBottom: 4, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 }}>
                          <span style={{ fontStyle: 'italic', color: '#9CA3AF' }}>Select request(s)</span>
                          <Form.Item name={[field.name, 'service_request']} style={{ marginBottom: 0, flex: 1, minWidth: 120 }}>
                            <Input variant="borderless" placeholder="Soft, China" style={{ paddingLeft: 0, fontWeight: 600 }} />
                          </Form.Item>
                        </div>

                        <Form.Item name={[field.name, 'room_name']} hidden>
                          <Input />
                        </Form.Item>
                        <Form.Item name={[field.name, 'room_item_type']} hidden>
                          <Input />
                        </Form.Item>
                        {/* <Form.Item name={[field.name, 'price']} hidden={mode === 'create'} style={{ marginBottom: 0 }}>
                          <Input />
                        </Form.Item> */}
                      </div>
                    );
                  })}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '8px 0 4px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <PlusCircleOutlined style={{ fontSize: 17, color: '#9CA3AF' }} />
                      <button
                        type="button"
                        onClick={() =>
                          add({
                            service_id: undefined,
                            therapist_id: form.getFieldValue(['items', 0, 'therapist_id']),
                            duration: form.getFieldValue(['items', 0, 'duration']) || 60,
                            start_time: form.getFieldValue(['items', 0, 'start_time']),
                            requested_person: false,
                            service_request: '',
                            room_id: undefined,
                            room_name: '',
                            room_item_type: '',
                            price: '0.00',
                          })
                        }
                        style={{
                          border: 'none',
                          background: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          color: '#6B7280',
                          fontSize: 14,
                        }}
                      >
                        Add service
                      </button>
                    </div>
                  </div>
                </div>
              );
            }}
          </Form.List>

          <Form.Item
            label="Booking source"
            name="source"
            dependencies={['customer_id']}
            rules={[ruleRequiredWhenCustomer(form, mode, 'Select source')]}
            style={{ marginBottom: 12 }}
          >
            <Select
              className="bf-source"
              placeholder="Select Source"
              options={SOURCE_OPTIONS}
              suffixIcon={<DownOutlined style={{ fontSize: 11, color: '#9CA3AF' }} />}
              variant="borderless"
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item label="Notes (optional)" name="note" style={{ marginBottom: 0 }}>
            <Input.TextArea
              className="bf-notes"
              rows={3}
              placeholder="Notes (Optional)"
              variant="borderless"
            />
          </Form.Item>
        </div>
      </Form>

      <Modal
        title="Create Customer"
        open={createCustomerOpen}
        onCancel={() => {
          setCreateCustomerOpen(false);
          customerForm.resetFields();
          customerForm.setFieldsValue({ phone_country_code: '+65' });
        }}
        onOk={createCustomer}
        confirmLoading={creatingCustomer}
        destroyOnClose
      >
        <Form form={customerForm} layout="vertical" initialValues={{ phone_country_code: '+65' }}>
          <Form.Item name="name" label="First Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="lastname" label="Last Name">
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, message: 'Email is required' }, { type: 'email', message: 'Enter a valid email' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="Contact Number" required>
            <div style={{ display: 'flex', gap: 8, width: '100%', alignItems: 'flex-start' }}>
              <Form.Item
                name="phone_country_code"
                rules={[{ required: true, message: 'Select code' }]}
                style={{ marginBottom: 0, flex: '0 0 auto' }}
              >
                <Select options={PHONE_COUNTRY_OPTIONS} style={{ width: 140 }} showSearch optionFilterProp="label" />
              </Form.Item>
              <Form.Item
                name="phone_local"
                rules={[
                  { required: true, message: 'Enter mobile number' },
                  {
                    pattern: /^\d{6,15}$/,
                    message: 'Enter 6–15 digits (without country code)',
                  },
                ]}
                style={{ marginBottom: 0, flex: 1, minWidth: 0 }}
              >
                <Input placeholder="e.g. 91234567" maxLength={15} />
              </Form.Item>
            </div>
          </Form.Item>
          <Form.Item name="gender" label="Gender" rules={[{ required: true, message: 'Select gender' }]}>
            <Select placeholder="Select gender" options={GENDER_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
