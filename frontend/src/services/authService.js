
const API_BASE_URL = '';

export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const responseText = await response.text();

  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Invalid server response (HTTP ${response.status})`,
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      data.error || data.message || `Login failed (HTTP ${response.status})`,
    );
  }

  if (!data.access_token) {
    throw new Error('Login response does not contain an access token');
  }

  sessionStorage.setItem('access_token', data.access_token);

  return data;
}
