
import api from './api';

export async function loginUser(email, password) {
  const response = await api.post('/auth/login', {
    email,
    password,
  });

  return response.data;
}

export async function registerUser(username, email, password) {
  const response = await api.post('/auth/register', {
    username,
    email,
    password,
  });

  return response.data;
}

export async function registerHr(payload) {
  const response = await api.post('/auth/register-hr', payload);
  return response.data;
}

export async function checkHrRegistrationStatus(token) {
  const response = await api.get('/auth/registration-status', {
    params: { token },
  });
  return response.data;
}
