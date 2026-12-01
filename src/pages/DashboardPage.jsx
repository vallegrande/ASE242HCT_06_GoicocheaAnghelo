
import { ArrowDownRight, ArrowUpRight, ShoppingBag, Wallet, ReceiptText, ChartNoAxesCombined } from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis, PieChart, Pie, Cell,
} from 'recharts'
import { salesData, monthlySales, categorySales, orders, formatCurrency, formatCompactCurrency } from '../data/salesData'

// NUEVO: Componente reutilizable para mostrar indicadores del negocio.
function KpiCard({ label, value, detail, icon: Icon, trend = '+10.4%' }) {
  return (
    <article className="kpi-card">
      <div className="flex justify-between items-center gap-3">
        <span className="kpi-label">{label}</span>
        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 grid place-items-center">
          <Icon size={18} />
        </div>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">
        <span className="positive"><ArrowUpRight size={13} className="inline" /> {trend}</span>
        <span> {detail}</span>
      </div>
    </article>
  )
}

// NUEVO: Asigna un estilo visual según el estado del pedido.
function StatusPill({ status }) {
  const className = status === 'Completado'
    ? 'completed'
    : status === 'Pendiente' ? 'pending' : 'cancelled'

  return <span className={`pill ${className}`}>{status}</span>
}

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">RESUMEN GENERAL</div>
          <h1 className="page-title">¡Hola! Aquí está tu tienda.</h1>
          <p className="page-subtitle">Una vista rápida del rendimiento comercial de tu negocio.</p>
        </div>
        <div className="text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-3 py-2">
          Periodo: enero – junio 2026
        </div>
      </section>

      {/* NUEVO: Tarjetas con los principales indicadores de ventas y pedidos. */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Ventas totales" value={formatCompactCurrency(salesData.totalSales)} detail="vs. periodo anterior" icon={Wallet} trend="+10.4%" />
        <KpiCard label="Pedidos recibidos" value={salesData.totalOrders.toLocaleString('es-PE')} detail="vs. periodo anterior" icon={ShoppingBag} trend="+10.3%" />
        <KpiCard label="Ticket promedio" value={formatCurrency(salesData.averageTicket)} detail="por pedido" icon={ReceiptText} trend="+4.8%" />
        <KpiCard label="Categoría principal" value={salesData.topCategory} detail="mayores ingresos" icon={ChartNoAxesCombined} trend="+8.2%" />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* NUEVO: Gráfico de área para visualizar las ventas mensuales. */}
        <article className="panel xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="panel-title">Evolución de ventas</h2>
              <p className="panel-subtitle">Ingresos mensuales en soles (S/)</p>
            </div>
            <div className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-lg">2026</div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySales} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#edf2f7" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#91a0b4', fontSize: 11 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#91a0b4', fontSize: 10 }} tickFormatter={(v) => `${v / 1000}k`} width={38} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={{ borderRadius: 12, border: '1px solid #e5edf6', fontSize: 12 }} />
                <Area type="monotone" dataKey="sales" name="Ventas" stroke="#3478f6" strokeWidth={3} fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-400 mt-3">Fuente: conjunto de datos de demostración.</p>
        </article>

        {/* NUEVO: Gráfico circular para comparar las categorías de venta. */}
        <article className="panel">
          <h2 className="panel-title">Ventas por categoría</h2>
          <p className="panel-subtitle">Distribución de ingresos</p>
          <div className="h-52 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categorySales} dataKey="value" nameKey="name" innerRadius={55} outerRadius={78} paddingAngle={3} stroke="none">
                  {categorySales.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-1">
            {categorySales.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  {item.name}
                </div>
                <span className="font-bold text-slate-700">{formatCompactCurrency(item.value)}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* NUEVO: Tabla de los cinco pedidos más recientes. */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="panel-title">Pedidos recientes</h2>
            <p className="panel-subtitle">Últimas transacciones de ejemplo</p>
          </div>
          <a href="/reportes" className="text-xs font-bold text-blue-600 hover:text-blue-800">Ver todos los reportes →</a>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Producto</th><th>Fecha</th><th>Importe</th><th>Estado</th></tr></thead>
            <tbody>
              {orders.slice(0, 5).map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td><td>{order.customer}</td><td>{order.product}</td>
                  <td>{order.date}</td><td>{formatCurrency(order.amount)}</td>
                  <td><StatusPill status={order.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
