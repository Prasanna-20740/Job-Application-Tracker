
import { useCallback, useEffect, useState } from 'react';
import {
  getApplications,
  updateApplication,
} from '../services/applicationService';

export default function useApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await getApplications();
      setApplications(data.applications || []);
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to load applications',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    getApplications()
      .then((data) => {
        if (!cancelled) {
          setApplications(data.applications || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.data?.error || 'Failed to load applications',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const changeStatus = async (applicationId, newStatus) => {
    const previousApplications = applications;

    // Optimistic update
    setApplications((current) =>
      current.map((application) =>
        application.id === applicationId
          ? { ...application, status: newStatus }
          : application,
      ),
    );

    try {
      await updateApplication(applicationId, { status: newStatus });
    } catch (err) {
      setApplications(previousApplications);
      setError(
        err.response?.data?.error || 'Failed to update status',
      );
    }
  };

  return {
    applications,
    loading,
    error,
    fetchApplications,
    changeStatus,
  };
}
