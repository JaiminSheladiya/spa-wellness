import React, { useEffect, useState } from 'react';
import { Button, Drawer, Dropdown, notification } from 'antd';
import { EditOutlined, MoreOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

import { useUIStore } from '../../store/useUIStore';
import { useBookingStore } from '../../store/useBookingStore';
import { useCalendarStore } from '../../store/useCalendarStore';
import BookingDetails from './BookingDetails';
import BookingForm from './BookingForm';
import CancelDeleteBookingModal from './CancelDeleteBookingModal';
import { bookingApi } from '../../api/bookingApi';
import { USER_ID_STORAGE_KEY } from '../../api/authApi';
import {
  extractBookingDetailsData,
  findItemInBookingDetails,
  flattenBookingItemList,
  mergeCalendarRowWithBookingDetails,
} from '../../utils/bookingDetailUtils';
import { buildCreateItemPayload, buildEditItemPayload } from '../../utils/bookingPayloadUtils';
import logger from '../../utils/logger';

const BRAND = '#2C1308';
const ORANGE = '#EA580C';

export default function BookingDrawer({ onBookingsChanged }) {
  const drawerOpen = useUIStore((s) => s.drawerOpen);
  const selectedBookingId = useUIStore((s) => s.selectedBookingId);
  const drawerMode = useUIStore((s) => s.drawerMode);
  const pendingCreateSlot = useUIStore((s) => s.pendingCreateSlot);
  const setDrawerOpen = useUIStore((s) => s.setDrawerOpen);
  const setDrawerMode = useUIStore((s) => s.setDrawerMode);
  const setSelectedBookingId = useUIStore((s) => s.setSelectedBookingId);
  const clearPendingCreateSlot = useUIStore((s) => s.clearPendingCreateSlot);
  const drawerViewOnly = useUIStore((s) => s.drawerViewOnly);
  const setDrawerViewOnly = useUIStore((s) => s.setDrawerViewOnly);

  const selectedDate = useCalendarStore((s) => s.selectedDate);
  const bookingOutletId = useCalendarStore((s) => s.bookingOutletId);
  const bookingOutletTypeId = useCalendarStore((s) => s.bookingOutletTypeId);

  const updateBookingInStore = useBookingStore((s) => s.updateBooking);
  const removeBooking = useBookingStore((s) => s.removeBooking);
  const removeAllItemsForBooking = useBookingStore((s) => s.removeAllItemsForBooking);
  const [submitting, setSubmitting] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelModalBooking, setCancelModalBooking] = useState(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [detailMerged, setDetailMerged] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [paymentStatusSubmitting, setPaymentStatusSubmitting] = useState(false);

  const booking = useBookingStore((s) => (selectedBookingId != null ? s.bookingsMap.get(selectedBookingId) : null));

  const displayBooking = detailMerged ?? booking;

  useEffect(() => {
    if (!drawerOpen || drawerMode !== 'view' || !booking?.booking_id) {
      setDetailMerged(null);
      setDetailLoading(false);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setDetailMerged(null);
    bookingApi
      .getBookingDetails(booking.booking_id)
      .then((res) => {
        if (cancelled) return;
        const extracted = extractBookingDetailsData(res);
        if (!extracted) {
          setDetailMerged(null);
          return;
        }
        const item = findItemInBookingDetails(extracted.bookingItemGroups, booking.id);
        const merged = mergeCalendarRowWithBookingDetails(booking, extracted.header, item);
        const allLineItems = flattenBookingItemList(extracted.bookingItemGroups);
        merged._all_line_items = allLineItems;
        merged._selected_line_item_id = booking.id;
        setDetailMerged(merged);
      })
      .catch(() => {
        if (!cancelled) setDetailMerged(null);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [drawerOpen, drawerMode, booking, selectedBookingId]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    clearPendingCreateSlot();
    setDrawerViewOnly(false);
  };

  const refetchBookingDetailsIntoDrawer = async () => {
    if (!booking?.booking_id) return;
    const res = await bookingApi.getBookingDetails(booking.booking_id);
    const extracted = extractBookingDetailsData(res);
    if (!extracted) return;
    const item = findItemInBookingDetails(extracted.bookingItemGroups, booking.id);
    const merged = mergeCalendarRowWithBookingDetails(booking, extracted.header, item);
    const allLineItems = flattenBookingItemList(extracted.bookingItemGroups);
    merged._all_line_items = allLineItems;
    merged._selected_line_item_id = booking.id;
    setDetailMerged(merged);
  };

  const handleAdvancePaymentStatus = async (nextStatus) => {
    const b = displayBooking;
    if (!b?.booking_id || !nextStatus) return;
    setPaymentStatusSubmitting(true);
    try {
      await bookingApi.updatePaymentStatus({
        companyId: b.company_id ?? 1,
        bookingId: b.booking_id,
        status: nextStatus,
        panel: 'outlet',
        outletType: bookingOutletTypeId ?? 1,
      });
      notification.success({ message: 'Booking status updated successfully.' });
      updateBookingInStore({
        ...b,
        booking_status: nextStatus,
      });
      await refetchBookingDetailsIntoDrawer();
      onBookingsChanged?.();
    } catch (error) {
      notification.error({
        message: 'Status update failed',
        description: error?.response?.data?.message || error?.message || 'Request failed',
      });
      logger.error('BOOKING_PAYMENT_STATUS_UPDATE_FAILED', error);
    } finally {
      setPaymentStatusSubmitting(false);
    }
  };

  const openCancelDeleteModal = (b) => {
    setCancelModalBooking(b);
    setCancelModalOpen(true);
  };

  const closeCancelDeleteModal = () => {
    if (cancelSubmitting) return;
    setCancelModalOpen(false);
    setCancelModalBooking(null);
  };

  const handleConfirmCancelDelete = async (choice) => {
    const b = cancelModalBooking;
    if (!b) return;

    setCancelSubmitting(true);
    try {
      const companyId = b.company_id ?? 1;

      if (choice === 'delete') {
        const destroyId = b.booking_id ?? b.id;
        await bookingApi.destroyBooking(destroyId);
        if (b.booking_id != null) {
          removeAllItemsForBooking(b.booking_id);
        } else {
          removeBooking(b.id);
        }
        notification.success({ message: 'Booking deleted' });
      } else {
        const cancelBookingId = b.booking_id ?? b.id;
        const cancelType = choice === 'noshow' ? 'noshow' : 'normal';
        await bookingApi.cancelBookingItem({
          companyId,
          bookingId: cancelBookingId,
          type: cancelType,
          panel: 'outlet',
        });
        if (b.booking_id != null) {
          removeAllItemsForBooking(b.booking_id);
        } else {
          removeBooking(b.id);
        }
        notification.success({
          message: cancelType === 'noshow' ? 'Booking marked as no-show' : 'Booking cancelled',
        });
      }

      setCancelModalOpen(false);
      setCancelModalBooking(null);
      setSelectedBookingId(null);
      closeDrawer();
      onBookingsChanged?.();
    } catch (error) {
      notification.error({
        message: choice === 'delete' ? 'Delete failed' : 'Cancel failed',
        description: error?.response?.data?.message || error?.message || 'Request failed',
      });
      logger.error('BOOKING_CANCEL_OR_DELETE_FAILED', error);
    } finally {
      setCancelSubmitting(false);
    }
  };

  const headerTitleText =
    drawerMode === 'view' && booking
      ? 'Appointment'
      : drawerMode === 'create'
        ? 'New Booking'
        : 'Update Booking';

  const handleCreate = async (values) => {
    setSubmitting(true);
    try {
      const updatedBy = Number(localStorage.getItem(USER_ID_STORAGE_KEY)) || 229061;
      const customerName = values.customer_name || '';
      const itemsPayload = (values.items || []).map((item, idx) => buildCreateItemPayload(item, customerName, idx));
      const first = values.items?.[0];
      const startTime = first?.start_time?.format ? first.start_time.format('HH:mm') : '09:00';

      const form = new FormData();
      form.append('company', '1');
      form.append('outlet', String(bookingOutletId || 1));
      form.append('outlet_type', String(bookingOutletTypeId || 2));
      form.append('booking_type', '1');
      form.append('customer', String(Number(values.customer_id)));
      form.append('created_by', String(updatedBy));
      form.append('items', JSON.stringify(itemsPayload));
      form.append('currency', 'SGD');
      form.append('source', values.source || 'WhatsApp');
      form.append('payment_type', 'payatstore');
      form.append('service_at', `${values.service_date} ${startTime}`);
      form.append('panel', 'outlet');
      form.append('membership', values.membership ? '1' : '0');
      form.append('note', values.note || '');
      form.append('type', 'manual');

      await bookingApi.createBooking(form);

      notification.success({ message: 'Booking created' });
      logger.info('BOOKING_CREATED', {});
      closeDrawer();
      setDrawerMode('view');
      setSelectedBookingId(null);
      onBookingsChanged?.();
    } catch (error) {
      notification.error({
        message: 'Create booking failed',
        description: error?.response?.data?.message || error?.message || 'Unable to create booking',
      });
      logger.error('BOOKING_CREATE_FAILED', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (values) => {
    if (!booking) return;
    setSubmitting(true);
    try {
      const updatedBy = Number(localStorage.getItem(USER_ID_STORAGE_KEY)) || 229061;
      const customerName = values.customer_name || '';
      const itemsPayload = (values.items || []).map((item, idx) =>
        buildEditItemPayload(item, booking, customerName, idx, values.service_date)
      );

      const first = values.items?.[0];
      const startTime = first?.start_time?.format ? first.start_time.format('HH:mm') : '09:00';

      const form = new FormData();
      form.append('company', String(booking.company_id || 1));
      form.append('outlet', String(booking.outlet_id || 1));
      form.append('items', JSON.stringify(itemsPayload));
      form.append('currency', booking.currency || 'SGD');
      form.append('source', values.source || booking.source || 'Walk-in');
      form.append('service_at', `${values.service_date} ${startTime}`);
      form.append('customer', String(booking.booking_user_id));
      form.append('panel', 'outlet');
      form.append('updated_by', String(updatedBy));
      form.append('booking_type', String(booking.booking_type_id || 1));
      form.append('membership', values.membership ? '1' : '0');
      form.append('note', values.note || '');

      await bookingApi.updateBooking(booking.booking_id, form);

      updateBookingInStore({
        ...booking,
        customer_name: values.customer_name,
        service: booking.service,
        therapist_id: Number(first?.therapist_id),
        start_time: `${startTime}:00`,
        end_time: `${dayjs(`2000-01-01 ${startTime}`, 'YYYY-MM-DD HH:mm').add(Number(first?.duration || 60), 'minute').format('HH:mm')}:00`,
        duration: Number(first?.duration || booking.duration),
        totalDuration: Number(first?.duration || booking.duration),
        service_date: values.service_date,
        note: values.note || '',
      });

      notification.success({ message: 'Booking updated' });
      logger.info('BOOKING_UPDATED', { booking_id: booking.booking_id, item_id: booking.id });
      setDrawerMode('view');
      onBookingsChanged?.();
    } catch (error) {
      notification.error({
        message: 'Update booking failed',
        description: error?.response?.data?.message || error?.message || 'Unable to update booking',
      });
      logger.error('BOOKING_UPDATE_FAILED', error);
    } finally {
      setSubmitting(false);
    }
  };

  const showAppointmentHeaderActions = drawerMode === 'view' && booking && !drawerViewOnly;

  return (
    <>
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: BRAND }}>{headerTitleText}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            {showAppointmentHeaderActions ? (
              <>
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      {
                        key: 'cancel-delete',
                        danger: true,
                        label: 'Cancel / Delete',
                        onClick: () => openCancelDeleteModal(booking),
                      },
                    ],
                  }}
                >
                  <Button type="text" icon={<MoreOutlined style={{ fontSize: 18 }} />} aria-label="More actions" />
                </Dropdown>
                <Button
                  type="text"
                  icon={<EditOutlined style={{ fontSize: 18 }} />}
                  aria-label="Edit booking"
                  onClick={() => {
                    setDrawerViewOnly(false);
                    setDrawerMode('edit');
                  }}
                />
              </>
            ) : (
              <Button onClick={closeDrawer} style={{ borderColor: ORANGE, color: ORANGE, fontWeight: 600 }}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      }
      closable={false}
      open={drawerOpen}
      onClose={closeDrawer}
      width={420}
      destroyOnClose
      styles={{ body: { paddingTop: 8, paddingLeft: 16, paddingRight: 16 } }}
      footer={
        drawerMode === 'view' ? null : (
          <Button
            type="primary"
            block
            size="large"
            loading={submitting}
            htmlType="submit"
            form="booking-form-drawer"
            style={{
              background: BRAND,
              borderColor: BRAND,
              borderRadius: 6,
              height: 44,
              fontWeight: 600,
            }}
          >
            {drawerMode === 'create' ? 'Save' : 'Save Changes'}
          </Button>
        )
      }
    >
      {drawerMode === 'view' ? (
        <BookingDetails
          booking={displayBooking}
          loading={detailLoading}
          allowPaymentStatusActions={!drawerViewOnly}
          onAdvancePaymentStatus={handleAdvancePaymentStatus}
          paymentStatusSubmitting={paymentStatusSubmitting}
        />
      ) : (
        <BookingForm
          key={drawerMode === 'create' ? `create-${pendingCreateSlot?.startMinutes ?? 0}` : `edit-${booking?.id ?? 'x'}`}
          booking={booking}
          mode={drawerMode}
          selectedDate={selectedDate}
          createContext={pendingCreateSlot}
          onSubmit={drawerMode === 'create' ? handleCreate : handleEdit}
          submitting={submitting}
        />
      )}
    </Drawer>
    <CancelDeleteBookingModal
      open={cancelModalOpen}
      onClose={closeCancelDeleteModal}
      onConfirm={handleConfirmCancelDelete}
      submitting={cancelSubmitting}
    />
    </>
  );
}
