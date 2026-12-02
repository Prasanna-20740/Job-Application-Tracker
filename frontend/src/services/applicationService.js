
export async function createApplication(applicationData) {
  const token = sessionStorage.getItem('access_token');

  if (!token) {
    throw new Error('Please login before adding an application');
  }

  const response = await fetch('/api/applications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(applicationData),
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
      data.error || data.message || 'Failed to create application',
    );
  }

  return data;
}
