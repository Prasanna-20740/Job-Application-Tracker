
import api from './api';

export async function searchJobs(keyword, location) {
  const response = await api.get('/jobs/search', {
    params: {
      q: keyword,
      location,
    },
  });

  return response.data;
}
