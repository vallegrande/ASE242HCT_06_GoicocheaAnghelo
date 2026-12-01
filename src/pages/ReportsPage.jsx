import { useMemo, useState } from 'react'
import { Download, Search, ShoppingBag, Wallet, Filter } from 'lucide-react'
import { orders, formatCurrency } from '../data/salesData'

function StatusPill({ status }) {
  const variant = status === 'Completado' ? 'completed' : status === 'Pendiente' ? 'pending' : 'cancelled'
  return <span className={`pill ${variant}`}>{status}</span>
}

export default function ReportsPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Todos')

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const query = search.toLowerCase().trim()
    const matchesSearch = `${order.id} ${order.customer} ${order.product}`.toLowerCase().includes(query)
    const matchesStatus = status === 'Todos' || order.status === status
    return matchesSearch && matchesStatus
  }), [search, status])

  const total = filteredOrders.reduce((sum, order) => sum + order.amount, 0)

  // NUEVO: generar y descargar un CSV con los resultados filtrados
  function exportCsv() {
    const columns = ['Pedido', 'Cliente', 'Producto', 'Fecha', 'Importe', 'Estado']
    const rows = filteredOrders.map((o) => [o.id, o.customer, o.product, o.date, o.amount, o.status])
    const escapeCell = (value) => `"${String(value).replaceAll('"', '""')}"`
    const csv = '\uFEFF' + [columns, ...rows].map((row) => row.map(escapeCell).join(';')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'reporte-pedidos.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">ANÁLISIS COMERCIAL</div>
          <h1 className="page-title">Reportes de ventas</h1>
          <p className="page-subtitle">Consulta y exporta la información comercial de la tienda.</p>
        </div>
        <button className="btn-primary" onClick={exportCsv}><Download size={16} /> Exportar CSV</button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <article className="kpi-card">
          <div className="flex justify-between items-center">
            <span className="kpi-label">Pedidos encontrados</span>
            <ShoppingBag size={19} className="text-blue-600" />
          </div>
          <div className="kpi-value">{filteredOrders.length}</div>
          <div className="kpi-foot">Resultados según los filtros aplicados</div>
        </article>
        <article className="kpi-card">
          <div className="flex justify-between items-center">
            <span className="kpi-label">Importe de los resultados</span>
            <Wallet size={19} className="text-blue-600" />
          </div>
          <div className="kpi-value">{formatCurrency(total)}</div>
          <div className="kpi-foot">Suma de los pedidos filtrados</div>
        </article>
      </section>

      <section className="panel">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="field pl-9" placeholder="Buscar pedido, cliente o producto..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-400" />
            <select className="field" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por estado">
              <option>Todos</option><option>Completado</option><option>Pendiente</option><option>Cancelado</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="panel-title">Detalle de pedidos</h2>
          <span className="text-xs text-slate-400">{filteredOrders.length} registros</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Producto</th><th>Fecha</th><th>Importe</th><th>Estado</th></tr></thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td><td>{order.customer}</td><td>{order.product}</td>
                  <td>{order.date}</td><td>{formatCurrency(order.amount)}</td>
                  <td><StatusPill status={order.status} /></td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr><td colSpan="6" className="text-center py-8 text-slate-400">No se encontraron pedidos para esta búsqueda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400 mt-4">Estos registros son demostrativos. El reporte se podrá alimentar desde la API al integrar el backend.</p>
      </section>
    </div>
  )
}
