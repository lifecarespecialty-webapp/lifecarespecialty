import { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import LoginForm from './components/LoginForm';
import AdminDashboard from './admin_pages/AdminDashboard';
import UserList from './admin_pages/UserList';
import CreateUser from './admin_pages/CreateUser';
import EditUser from './admin_pages/EditUser';
import EditProfile from './pages/EditProfile';
import ConfirmArchive from './admin_pages/ConfirmArchive';
import ArchivedUsers from './admin_pages/ArchivedUsers';
import ChangePassword from './pages/ChangePassword';
import ResetPassword from './admin_pages/ResetPassword';
import NavBar from './components/NavBar';
import SuperadminDashboard from './superadmin_pages/SuperadminDashboard';
import CreateAdmin from './superadmin_pages/CreateAdmin';
import CreatePractice from './superadmin_pages/CreatePractice';
import PracticeList from './superadmin_pages/PracticeList';
import EditPractice from './superadmin_pages/EditPractice';
import SuperadminEditUser from './superadmin_pages/SuperadminEditUser';
import SuperadminUserList from './superadmin_pages/SuperadminUserList';
import SuperadminArchivedUserList from './superadmin_pages/SuperadminArchivedUserList';
import SuperadminUnarchiveUser from './superadmin_pages/SuperadminUnarchiveUser';
import SuperadminConfirmArchiveUser from './superadmin_pages/SuperadminConfirmArchiveUser';
import PatientDashboard from './pages/PatientDashboard';
import CreatePatient from './pages/CreatePatient';
import PatientList from './pages/PatientList';
import ArchivedPatientList from './pages/ArchivedPatientList';
import EditPatient from './pages/EditPatient';
import ConfirmArchivePatient from './pages/ConfirmArchivePatient';
import PrescriptionDashboard from './pages/PrescriptionDashboard';
import CreatePrescription from './pages/CreatePrescription';
import PrescriptionList from './pages/PrescriptionList';
import PrescriptionDetail from './pages/PrescriptionDetail';
import HistoryPrescriptionList from './pages/HistoryPrescriptionList';
import ConfirmArchivePrescription from './pages/ConfirmArchivePrescription';
import ConfirmApprovePrescription from './pages/ConfirmApprovePrescription';
import ConfirmDenyPrescription from './pages/ConfirmDenyPrescription';
import ConfirmRePrescribe from './pages/ConfirmRePrescribe';
import AuditLogs from './superadmin_pages/AuditLogs';
import NotificationList from './pages/NotificationList';
import { useNavigate, Routes, Route, Navigate } from 'react-router-dom';

function App() {
  const [token, setToken] = useState(localStorage.getItem('jwt') || '');
  const [user, setUser] = useState(null);
  const [checkingProfile, setCheckingProfile] = useState(false);
  const navigate = useNavigate();

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    if (!token) {
      refreshAccessToken();
      return;
    }

    try {
      const decoded = jwtDecode(token);
      const now = Date.now() / 1000;
      if (decoded.exp < now) {
        refreshAccessToken();
      } else {
        setUser(decoded);
      }
    } catch {
      handleLogout();
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const decoded = jwtDecode(token);
    const now = Date.now() / 1000;
    const refreshInMs = Math.max((decoded.exp - now - 60) * 1000, 0);

    console.log(`Will refresh token in ${Math.round(refreshInMs / 1000)} seconds`);

    const timeout = setTimeout(refreshAccessToken, refreshInMs);
    return () => clearTimeout(timeout);
  }, [token]);

  // Directly apply inline dark mode styles to document.body
  useEffect(() => {
    if (user?.dark_mode) {
      document.body.style.backgroundColor = '#121212';
      document.body.style.color = '#e0e0e0';
    } else {
      document.body.style.backgroundColor = 'white';
      document.body.style.color = 'black';
    }
  }, [user]);

  // Check profile completeness after login
  useEffect(() => {
    const checkProfileCompleteness = async () => {
      if (!token || !user) return;

      try {
        const res = await fetch(`${API}/api/profile`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });

        if (res.ok) {
          const data = await res.json();
          const { first_name, last_name } = data;

          if (!first_name?.trim() || !last_name?.trim()) {
            console.log('Incomplete profile — redirecting to /profile');
            setCheckingProfile(true);
            navigate('/profile');
          }
        }
      } catch (err) {
        console.error('Error checking profile completeness:', err.message);
      }
    };

    checkProfileCompleteness();
  }, [user, token, API, navigate]);

  const refreshAccessToken = async () => {
    try {
      const res = await fetch(API + '/api/refresh', {
        method: 'POST',
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Refresh failed');

      const data = await res.json();
      const newToken = data.token;
      const decoded = jwtDecode(newToken);

      localStorage.setItem('jwt', newToken);
      setToken(newToken);
      setUser(decoded);
    } catch (err) {
      console.warn('Token refresh error:', err.message);
      handleLogout();
    }
  };

  const handleLogin = (newToken, userObj) => {
    localStorage.setItem('jwt', newToken);
    setToken(newToken);
    setUser(userObj);
  };

  const handleLogout = () => {
    localStorage.removeItem('jwt');
    setToken('');
    setUser(null);
    document.body.style.backgroundColor = 'white';
    document.body.style.color = 'black';
    navigate('/login');
  };

  return (
    <>
      {user && <NavBar user={user} handleLogout={handleLogout} />}

      <Routes>
        <Route path="/"
          element={
            !user ? <Navigate to="/login" /> :
            user.role === 'superadmin' ? <Navigate to="/superadmin" /> :
            user.role === 'administrator' ? <Navigate to="/admin" /> :
            <Navigate to="/prescriptions" />
          }
        />
        <Route path="/login"
          element={
            !user ? <LoginForm onLogin={handleLogin} /> :
            user.role === 'superadmin' ? <Navigate to="/superadmin" /> :
            user.role === 'administrator' ? <Navigate to="/admin" /> :
            <Navigate to="/prescriptions" />
          }
        />

        <Route path="/change-password" element={user ? <ChangePassword /> : <Navigate to="/login" />} />
        <Route path="/profile" element={user ? <EditProfile /> : <Navigate to="/login" />} />

        <Route path="/prescriptions" element={<PrescriptionDashboard />}>
          <Route index element={<PrescriptionList />} />
          <Route path="create" element={<CreatePrescription />} />
          <Route path="history" element={<HistoryPrescriptionList />} />
          <Route path=":id/archive" element={<ConfirmArchivePrescription />} />
          <Route path=":id/approve" element={<ConfirmApprovePrescription />} />
          <Route path=":id/deny" element={<ConfirmDenyPrescription />} />
          <Route path=":id/re-prescribe" element={<ConfirmRePrescribe />} />
          <Route path=":id" element={<PrescriptionDetail />} />
        </Route>

        <Route path="/patients" element={<PatientDashboard />}>
          <Route index element={<PatientList />} />
          <Route path="create" element={<CreatePatient />} />
          <Route path="archived" element={<ArchivedPatientList />} />
          <Route path=":id/edit" element={<EditPatient />} />
          <Route path=":id/archive" element={<ConfirmArchivePatient />} />
          <Route path=":id/confirm-archive" element={<ConfirmArchivePatient />} />
        </Route>

        <Route path="/admin"
          element={
            (user?.role === 'administrator' || user?.role === 'doctor' || user?.role === 'nurse')
              ? <AdminDashboard />
              : <Navigate to="/login" />
          }
        >
          <Route index element={<UserList />} />
          <Route path="create" element={<CreateUser />} />
          <Route path="edit" element={<EditUser />} />
          <Route path="users" element={<UserList />} />
          <Route path="confirm-archive" element={<ConfirmArchive />} />
          <Route path="archived" element={<ArchivedUsers />} />
          <Route path="reset-password" element={<ResetPassword />} />
        </Route>

        <Route path="/superadmin"
          element={user?.role === 'superadmin' ? <SuperadminDashboard /> : <Navigate to="/login" />}
        >
          <Route index element={<SuperadminUserList />} />
          <Route path="create-practice" element={<CreatePractice />} />
          <Route path="create-admin" element={<CreateAdmin />} />
          <Route path="practices" element={<PracticeList />} />
          <Route path="edit-practice" element={<EditPractice />} />
          <Route path="users" element={<SuperadminUserList />} />
          <Route path="edit-user" element={<SuperadminEditUser />} />
          <Route path="archive-user" element={<SuperadminConfirmArchiveUser />} />
          <Route path="archived-users" element={<SuperadminArchivedUserList />} />
          <Route path="unarchive-user" element={<SuperadminUnarchiveUser />} />
          <Route path="audit-logs" element={<AuditLogs />} />
        </Route>

        <Route path="/notifications" element={<NotificationList />} />

        <Route path="*" element={<h2>404 Not Found</h2>} />
      </Routes>
    </>
  );
}

export default App;
