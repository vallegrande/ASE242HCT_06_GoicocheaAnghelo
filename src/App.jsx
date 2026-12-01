
import { Navigate, Route, Routes } from 'react-router-dom' // MODIFICADO: usar react-router-dom
import AppLayout from './layouts/AppLayout'
import DashboardPage from './pages/DashboardPage'
import ReportsPage from './pages/ReportsPage'
import AssistantPage from './pages/AssistantPage'
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="reportes" element={<ReportsPage />} />
        <Route path="asistente" element={<AssistantPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
