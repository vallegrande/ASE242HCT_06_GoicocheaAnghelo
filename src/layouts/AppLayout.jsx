// MODIFICADO: importar desde react-router-dom
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Activity, Bot, ChartNoAxesCombined, LayoutDashboard, Sparkles } from 'lucide-react'

const navigation = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/reportes', label: 'Reportes', icon: ChartNoAxesCombined },
  { to: '/asistente', label: 'Asistente IA', icon: Bot },
]

const titles = {
  '/': 'Dashboard',
  '/reportes': 'Reportes',
  '/asistente': 'Asistente IA',
}

export default function AppLayout() {
  const location = useLocation()
  const title = titles[location.pathname] || 'Tienda Analytics'

  return (
    <div className="app-shell flex">
      <aside className="sidebar shrink-0">
        <div className="brand">
          <div className="brand-mark">T</div>
          <div className="brand-text">
            <div className="brand-name">Tienda Analytics</div>
            <div className="brand-caption">DATA INTELLIGENCE</div>
          </div>
        </div>

        <div className="nav-label">PLATAFORMA</div>
        <nav aria-label="Navegación principal">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="status-card">
            <div className="text-xs font-bold text-slate-700 mb-2">
              <Activity size={14} className="inline mr-1 text-blue-600" />
              Entorno de desarrollo
            </div>
            <div className="text-xs text-slate-500 leading-5">
              <span className="status-dot" />
              Datos de demostración
            </div>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <div className="text-xs text-slate-400">Plataforma / {title}</div>
            <div className="font-bold text-slate-700 text-sm mt-1">{title}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-bold text-slate-700">Administración</div>
              <div className="text-xs text-slate-400 mt-1">Vista de analítica</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 grid place-items-center font-bold text-sm">
              TA
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
          <footer className="text-center text-xs text-slate-400 mt-9">
            Tienda Analytics · Prototipo frontend · Datos simulados
          </footer>
        </main>
      </div>
    </div>
  )
}
