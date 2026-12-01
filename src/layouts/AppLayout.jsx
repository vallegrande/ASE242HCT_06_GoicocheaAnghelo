import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bot,
  ChevronRight,
  Database,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { dataSourceLabel, isMockMode } from '../services/admissionsApi'

const navigation = [
  { to: '/', label: 'Resumen de admisión', icon: LayoutDashboard, end: true },
  { to: '/postulantes', label: 'Postulantes', icon: Users },
  { to: '/asistente', label: 'Asistente Genie', icon: Bot },
]

const titles = {
  '/': 'Resumen de admisión',
  '/postulantes': 'Postulantes',
  '/asistente': 'Asistente Genie',
}

export default function AppLayout() {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const title = titles[location.pathname] || 'Resumen de admisión'

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  return (
    <div className="app-frame">
      <div className="app-shell">
        <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Navegación principal">
          <div className="brand">
            <div className="brand-mark">
              <GraduationCap size={22} strokeWidth={2.1} />
            </div>
            <div className="brand-text">
              <div className="brand-name">Admisión</div>
              <div className="brand-caption">DATABRICKS ANALYTICS</div>
            </div>
            <button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú">
              <X size={18} />
            </button>
          </div>

          <div className="nav-label">PLATAFORMA</div>
          <nav className="nav-list">
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{label}</span>
                <i className="nav-indicator" aria-hidden="true" />
              </NavLink>
            ))}
          </nav>

          <div className="sidebar-genie">
            <span className="genie-glow" aria-hidden="true" />
            <div className="sidebar-genie-head">
              <Sparkles size={14} />
              Genie para admisión
            </div>
            <p>
              Pregunta en lenguaje natural por carreras, regiones, campañas y tasas de admisión.
            </p>
            <NavLink to="/asistente" className="sidebar-genie-link">
              Abrir asistente <ChevronRight size={12} />
            </NavLink>
          </div>

          <div className="sidebar-bottom">
            <div className="status-card">
              <div className="status-card-title">
                <Database size={14} />
                {isMockMode ? 'Modo demostración' : 'Databricks · Gold'}
              </div>
              <p>
                {isMockMode
                  ? 'Explora el dashboard con datos de ejemplo. Configura .env para leer tus tablas reales.'
                  : `Datos conectados a ${dataSourceLabel}. Las consultas se ejecutan con un proxy seguro.`}
              </p>
            </div>

            <div className="sidebar-user">
              <div className="sidebar-avatar">AD</div>
              <div>
                <div className="sidebar-user-name">Equipo de admisión</div>
                <div className="sidebar-user-role">Análisis y planificación</div>
              </div>
            </div>
          </div>
        </aside>

        {menuOpen ? (
          <button
            className="sidebar-overlay"
            aria-label="Cerrar menú"
            onClick={() => setMenuOpen(false)}
          />
        ) : null}

        <div className="main-area">
          <header className="topbar">
            <div className="topbar-left">
              <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Abrir menú">
                <Menu size={19} />
              </button>
              <div className="breadcrumb">
                <span>Admisión</span>
                <ChevronRight size={13} />
                <strong>{title}</strong>
              </div>
            </div>
            <div className="topbar-right">
              <div className={`live-pill ${isMockMode ? 'is-demo' : ''}`}>
                <span className="live-dot" />
                {isMockMode ? 'Modo demo' : 'En vivo'}
              </div>
              <div className="topbar-meta">
                <span>Periodo actual</span>
                <strong>Nov 2026</strong>
              </div>
              <div className="topbar-avatar" aria-hidden="true">AD</div>
            </div>
          </header>

          <main className="page-content">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
