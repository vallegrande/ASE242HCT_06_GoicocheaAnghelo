
export const salesData = {
  totalSales: 124500,
  previousSales: 112800,
  totalOrders: 1280,
  previousOrders: 1160,
  averageTicket: 97.27,
  topCategory: 'Electrónica',
}

// NUEVO: Datos de ventas agrupados por mes para el gráfico del dashboard.
export const monthlySales = [
  { month: 'Ene', sales: 18200, orders: 180 },
  { month: 'Feb', sales: 21500, orders: 205 },
  { month: 'Mar', sales: 19800, orders: 194 },
  { month: 'Abr', sales: 26400, orders: 256 },
  { month: 'May', sales: 22100, orders: 218 },
  { month: 'Jun', sales: 16600, orders: 227 },
]

// NUEVO: Distribución de ventas por categoría para el gráfico circular.
export const categorySales = [
  { name: 'Electrónica', value: 48500, color: '#3b82f6' },
  { name: 'Accesorios', value: 32000, color: '#60a5fa' },
  { name: 'Hogar', value: 26000, color: '#93c5fd' },
  { name: 'Otros', value: 18000, color: '#bfdbfe' },
]

// NUEVO: Lista de pedidos simulados para las tablas del dashboard y reportes.
export const orders = [
  { id: 'ORD-1048', customer: 'María Torres', product: 'Laptop Pro 14', amount: 2499, status: 'Completado', date: '16/10/2026' },
  { id: 'ORD-1047', customer: 'Carlos Mendoza', product: 'Audífonos BT', amount: 189, status: 'Pendiente', date: '16/10/2026' },
  { id: 'ORD-1046', customer: 'Lucía Ramos', product: 'Teclado mecánico', amount: 320, status: 'Completado', date: '15/10/2026' },
  { id: 'ORD-1045', customer: 'Diego Flores', product: 'Monitor 27 pulgadas', amount: 899, status: 'Cancelado', date: '15/10/2026' },
  { id: 'ORD-1044', customer: 'Ana Castillo', product: 'Mouse inalámbrico', amount: 95, status: 'Completado', date: '14/10/2026' },
  { id: 'ORD-1043', customer: 'José Paredes', product: 'Webcam HD', amount: 210, status: 'Pendiente', date: '14/10/2026' },
]

// NUEVO: Función para mostrar importes en soles peruanos (PEN).
export const formatCurrency = (amount) =>
  new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    maximumFractionDigits: 2,
  }).format(amount)

// NUEVO: Función para mostrar importes grandes de forma abreviada en los gráficos.
export const formatCompactCurrency = (amount) =>
  new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount)
