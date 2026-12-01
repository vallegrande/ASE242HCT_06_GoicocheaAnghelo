import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import AssistantPage from './pages/AssistantPage'
import DashboardPage from './pages/DashboardPage'
import PostulantesPage from './pages/PostulantesPage'
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="postulantes" element={<PostulantesPage />} />
        <Route path="asistente" element={<AssistantPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
