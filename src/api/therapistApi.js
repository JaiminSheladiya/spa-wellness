import axiosInstance from './axiosInstance';

export async function getTherapists(params) {
  const res = await axiosInstance.get('/therapists', { params });
  return res.data;
}

export async function getTherapistTimings(params) {
  const res = await axiosInstance.get('/therapist-timings', { params });
  return res.data;
}

export const therapistApi = {
  getTherapists,
  getTherapistTimings,
};

export default therapistApi;

