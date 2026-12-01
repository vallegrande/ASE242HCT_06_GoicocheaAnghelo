const STATUS_MAP = {
  Admitido: { className: 'success', label: 'Admitido' },
  'En revisión': { className: 'warning', label: 'En revisión' },
  'No admitido': { className: 'danger', label: 'No admitido' },
  Completado: { className: 'success', label: 'Completado' },
  Pendiente: { className: 'warning', label: 'Pendiente' },
  Cancelado: { className: 'danger', label: 'Cancelado' },
}

export default function StatusPill({ status }) {
  const config = STATUS_MAP[status] ?? { className: 'neutral', label: status }
  return <span className={`status-pill ${config.className}`}>{config.label}</span>
}
