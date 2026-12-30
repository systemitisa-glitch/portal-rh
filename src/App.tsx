import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Employees = lazy(() => import('./pages/Employees'));
const Attendance = lazy(() => import('./pages/Attendance'));
const Incidents = lazy(() => import('./pages/Incidents'));
const Overtime = lazy(() => import('./pages/Overtime'));
const Payroll = lazy(() => import('./pages/Payroll'));
const Vacations = lazy(() => import('./pages/Vacations'));
const Settlement = lazy(() => import('./pages/Settlement'));
const Settings = lazy(() => import('./pages/Settings'));
const Training = lazy(() => import('./pages/Training'));
const Evaluations = lazy(() => import('./pages/Evaluations'));
const Assets = lazy(() => import('./pages/Assets'));
const Recruitment = lazy(() => import('./pages/Recruitment'));
const Kiosk = lazy(() => import('./pages/Kiosk'));
const Login = lazy(() => import('./pages/Login'));
const ColaboradorPortal = lazy(() => import('./pages/ColaboradorPortal'));

function AppRoutes() {
  const { user } = useAuth();

  // Not logged in -> Login
  if (!user) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/reloj" element={<Kiosk />} />
          <Route path="*" element={<Login />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Colaborador role -> Employee portal
  if (user.role === 'colaborador') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<ColaboradorPortal />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Kiosk role -> Only Checador
  if (user.role === 'kiosk') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<Kiosk />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // Admin role -> Full portal
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/reloj" element={<Kiosk />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="empleados" element={<Employees />} />
          <Route path="asistencia" element={<Attendance />} />
          <Route path="incidencias" element={<Incidents />} />
          <Route path="horas-extras" element={<Overtime />} />
          <Route path="prenomina" element={<Payroll />} />
          <Route path="vacaciones" element={<Vacations />} />
          <Route path="bajas" element={<Settlement />} />
          <Route path="capacitacion" element={<Training />} />
          <Route path="evaluaciones" element={<Evaluations />} />
          <Route path="activos" element={<Assets />} />
          <Route path="reclutamiento" element={<Recruitment />} />
          <Route path="configuracion" element={<Settings />} />
          <Route path="configuraciones" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
