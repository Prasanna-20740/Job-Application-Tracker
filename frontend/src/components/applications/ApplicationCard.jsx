import PropTypes from 'prop-types';
import Card from '../common/Card';
import StatusBadge from './StatusBadge';

function ApplicationCard({ application }) {
  return (
    <Card title={application.jobTitle} className="application-card">
      <div className="application-details">
        <p>
          <strong>Company:</strong> {application.company}
        </p>

        <p>
          <strong>Location:</strong> {application.location}
        </p>

        <p>
          <strong>Applied Date:</strong> {application.appliedDate}
        </p>

        <div className="application-status">
          <strong>Status:</strong>
          <StatusBadge status={application.status} />
        </div>
      </div>
    </Card>
  );
}

ApplicationCard.propTypes = {
  application: PropTypes.shape({
    jobTitle: PropTypes.string.isRequired,
    company: PropTypes.string.isRequired,
    location: PropTypes.string.isRequired,
    appliedDate: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
  }).isRequired,
};

export default ApplicationCard;
