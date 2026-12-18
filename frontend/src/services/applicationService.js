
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

// Delete application
export async function deleteApplication(applicationId) {
  const response = await api.delete(
    `/applications/${applicationId}`,
  );

  return response.data;
}

// Upload PDF resume
export async function uploadResume(applicationId, file, onUploadProgress) {
  const formData = new FormData();
  formData.append('resume', file);

  const response = await api.post(
    `/applications/${applicationId}/resume`,
    formData,
    {
      headers: {
        'Content-Type': false,
      },
      onUploadProgress,
    },
  );

  return response.data;
}

// Delete uploaded resume
export async function deleteResume(applicationId) {
  const response = await api.delete(
    `/applications/${applicationId}/resume`,
  );

  return response.data;
}
