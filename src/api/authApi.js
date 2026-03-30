import axiosInstance, { TOKEN_STORAGE_KEY } from './axiosInstance';

export const USER_ID_STORAGE_KEY = 'spa_user_id';

export async function login({ email, password, key_pass } = {}) {
  const res = await axiosInstance.post('/login', { email, password, key_pass });
  const token = res?.data?.data?.data?.token?.token;
  const userId = res?.data?.data?.data?.user?.id;

  if (!token) throw new Error('Login succeeded but no token was found in the response.');

  axiosInstance.defaults.headers.common.Authorization = token;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (userId != null) localStorage.setItem(USER_ID_STORAGE_KEY, String(userId));
  return res.data;
}

export const authApi = { login };
export default authApi;
