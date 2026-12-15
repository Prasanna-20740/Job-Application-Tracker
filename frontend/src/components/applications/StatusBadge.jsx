import { memo } from 'react';
import PropTypes from 'prop-types';
import Badge from '../common/Badge';

const statusVariants = {
  Applied: 'info',
  Shortlisted: 'success',
  Interview: 'warning',
  Selected: 'success',
  Rejected: 'danger',
  Pending: 'default',
};

function StatusBadge({ status }) {
  const variant = statusVariants[status] || 'default';

  return <Badge variant={variant}>{status}</Badge>;
}

StatusBadge.propTypes = {
  status: PropTypes.string.isRequired,
};

export default memo(StatusBadge);
