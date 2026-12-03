
import api from './api';

// Create application
export async function createApplication(applicationData) {
  const response = await api.post('/applications', applicationData);
  return response.data;
}

// Fetch applications
export async function getApplications(params = {}) {
  const response = await api.get('/applications', { params });
  return response.data;
}

// Update application status
export async function updateApplication(applicationId, applicationData) {
  const response = await api.patch(
    `/applications/${applicationId}`,
    applicationData,
  );

  return response.data;
}
