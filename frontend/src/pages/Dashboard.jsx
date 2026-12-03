
import useApplications from '../hooks/useApplications';

const STATUSES = [
  'APPLIED',
  'PHONE_SCREEN',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
];

export default function Dashboard() {
  const {
    applications,
    loading,
    error,
    fetchApplications,
    changeStatus,
  } = useApplications();

  if (loading) {
    return (
      <main>
        <h1>Dashboard</h1>
        <p>Loading applications...</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Dashboard</h1>

      {error && (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={fetchApplications}>
            Retry
          </button>
        </div>
      )}

      <h2>My Applications</h2>

      {applications.length === 0 && !error ? (
        <p>No applications found. Add your first application!</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Role</th>
              <th>Status</th>
              <th>Applied Date</th>
            </tr>
          </thead>

          <tbody>
            {applications.map((application) => (
              <tr key={application.id}>
                <td>{application.company}</td>
                <td>{application.role}</td>
                <td>
                  <select
                    value={application.status}
                    onChange={(event) =>
                      changeStatus(application.id, event.target.value)
                    }
                    aria-label={`Status for ${application.company}`}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{application.applied_date || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
