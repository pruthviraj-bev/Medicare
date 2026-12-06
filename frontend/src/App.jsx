import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import { roleHome } from './nav';
import Login from './pages/Login';
import DueNow from './pages/caregiver/DueNow';
import Today from './pages/caregiver/Today';
import ManagerDashboard from './pages/manager/Dashboard';
import DoctorHome from './pages/doctor/Home';

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={roleHome[user.role]} replace /> : <Login />} />
      <Route path="/" element={<Navigate to={user ? roleHome[user.role] : '/login'} replace />} />

      {/* Every page below is inside the Layout (top bar + tab bar) */}
      <Route element={<Layout />}>
        {/* ---- Caregiver (Person A) ---- */}
        <Route path="/caregiver/due" element={<ProtectedRoute roles={['caregiver']}><DueNow /></ProtectedRoute>} />
        <Route path="/caregiver/today" element={<ProtectedRoute roles={['caregiver']}><Today /></ProtectedRoute>} />

        {/* ---- Manager ---- */}
        <Route path="/manager" element={<ProtectedRoute roles={['manager']}><ManagerDashboard /></ProtectedRoute>} />
        {/* Person B: residents + staff pages go here, e.g.
            <Route path="/manager/residents" element={<ProtectedRoute roles={['manager']}><Residents /></ProtectedRoute>} /> */}
        {/* Person C: medicines (inventory) page goes here */}

        {/* ---- Doctor ---- */}
        <Route path="/doctor" element={<ProtectedRoute roles={['doctor']}><DoctorHome /></ProtectedRoute>} />
        {/* Person B: doctor's resident list / detail. Person C: prescribe form */}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
