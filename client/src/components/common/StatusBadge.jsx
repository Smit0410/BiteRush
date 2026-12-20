import Badge from './Badge';

const orderStatusMap = {
  pending: { label: 'Pending', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'info' },
  preparing: { label: 'Preparing', variant: 'info' },
  ready: { label: 'Ready', variant: 'primary' },
  picked_up: { label: 'Picked Up', variant: 'primary' },
  on_the_way: { label: 'On The Way', variant: 'secondary' },
  delivered: { label: 'Delivered', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'error' },
};

const donationStatusMap = {
  pending: { label: 'Pending Review', variant: 'warning' },
  available: { label: 'Available', variant: 'success' },
  claimed: { label: 'Claimed', variant: 'info' },
  completed: { label: 'Completed', variant: 'primary' },
  expired: { label: 'Expired', variant: 'error' },
};

const StatusBadge = ({ status, type = 'order' }) => {
  const map = type === 'donation' ? donationStatusMap : orderStatusMap;
  const { label, variant } = map[status] || { label: status, variant: 'default' };
  return <Badge variant={variant}>{label}</Badge>;
};

export default StatusBadge;
