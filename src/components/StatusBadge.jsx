const STATUS_CLASS_MAP = {
  AWAITING_CALL: 'badge-yellow',
  CONFIRMED: 'badge-green',
  PACKED: 'badge-green',
  OUT_FOR_DELIVERY: 'badge-orange',
  DELIVERED: 'badge-dark',
  DELIVERY_FAILED: 'badge-danger',
  CANCELLED: 'badge-muted',
}

const COD_CLASS_MAP = {
  UNCOLLECTED: 'badge-muted',
  COLLECTED: 'badge-dark',
  CANCELLED: 'badge-muted',
}

export function OrderStatusBadge({ status, label }) {
  const cls = STATUS_CLASS_MAP[status] || 'badge-muted'
  return <span className={`badge ${cls}`}>{label || status}</span>
}

export function CODStatusBadge({ status, label }) {
  const cls = COD_CLASS_MAP[status] || 'badge-muted'
  return <span className={`badge ${cls}`}>{label || status}</span>
}
