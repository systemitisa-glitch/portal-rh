import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Attendance from './pages/Attendance';
import Incidents from './pages/Incidents';
import Overtime from './pages/Overtime';
import Payroll from './pages/Payroll';
import Vacations from './pages/Vacations';
import Settlement from './pages/Settlement';
import Settings from './pages/Settings';
import Kiosk from './pages/Kiosk';

function App() {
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
          <Route path="configuracion" element={<Settings />} />
          <Route path="configuraciones" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
