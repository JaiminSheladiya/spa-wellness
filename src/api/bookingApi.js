import axiosInstance from './axiosInstance';
import logger from '../utils/logger';

export async function getBookingDetails(bookingId) {
  try {
    const res = await axiosInstance.get(`/bookings/booking-details/${bookingId}`);
    return res.data;
  } catch (error) {
    logger.error('BOOKING_DETAILS_FETCH_FAILED', error);
    throw error;
  }
}

export async function getBookings(params) {
  try {
    const res = await axiosInstance.get('/bookings/outlet/booking/list', { params });
    return res.data;
  } catch (error) {
    logger.error('BOOKINGS_FETCH_FAILED', error);
    throw error;
  }
}

export async function createBooking(payload) {
  const res = await axiosInstance.post('/bookings/create', payload);
  logger.info('BOOKING_CREATED', { id: res?.data?.data?.booking?.id });
  return res.data;
}

export async function updateBooking(id, payload) {
  const res = await axiosInstance.post(`/bookings/${id}`, payload);
  logger.info('BOOKING_UPDATED', { id });
  return res.data;
}

export async function cancelBookingItem({ companyId, bookingId, type = 'normal', panel = 'outlet' }) {
  const form = new FormData();
  form.append('company', String(companyId ?? '1'));
  form.append('id', String(bookingId));
  form.append('type', String(type));
  form.append('panel', String(panel));
  const res = await axiosInstance.post('/bookings/item/cancel', form, {
    headers: { 'Content-Type': false },
  });
  logger.info('BOOKING_ITEM_CANCELLED', { bookingId, type });
  return res.data;
}

export async function destroyBooking(id) {
  const res = await axiosInstance.delete(`/bookings/destroy/${id}`);
  logger.info('BOOKING_DESTROYED', { id });
  return res.data;
}

export async function updatePaymentStatus({ companyId, bookingId, status, panel = 'outlet', outletType = 1 }) {
  const form = new FormData();
  form.append('company', String(companyId ?? '1'));
  form.append('id', String(bookingId));
  form.append('status', String(status));
  form.append('panel', String(panel));
  form.append('outlet_type', String(outletType ?? '1'));
  const res = await axiosInstance.post('/bookings/update/payment-status', form, {
    headers: { 'Content-Type': false },
  });
  logger.info('BOOKING_PAYMENT_STATUS_UPDATED', { bookingId, status });
  return res.data;
}

export const bookingApi = {
  getBookingDetails,
  getBookings,
  createBooking,
  updateBooking,
  cancelBookingItem,
  destroyBooking,
  updatePaymentStatus,
};

export default bookingApi;
