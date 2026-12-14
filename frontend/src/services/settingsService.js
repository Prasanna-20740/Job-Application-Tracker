import api from './api';

// Fetch current user settings
export const getSettings = async () => {
  const response = await api.get('/settings');
  return response.data;
};

// Update profile details
export const updateProfile = async (profileData) => {
  const response = await api.put('/settings/profile', profileData);
  return response.data;
};

// Change account password
export const changePassword = async (passwordData) => {
  const response = await api.post('/settings/password', passwordData);
  return response.data;
};

// Save Slack webhook
export const saveSlackWebhook = async (webhookUrl) => {
  const response = await api.put('/settings/slack-webhook', {
    webhook_url: webhookUrl,
  });
  return response.data;
};

// Delete Slack webhook
export const deleteSlackWebhook = async () => {
  const response = await api.delete('/settings/slack-webhook');
  return response.data;
};
