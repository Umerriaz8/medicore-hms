import AdmissionsPage from "./pages/AdmissionsPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import PatientsPage from "./pages/PatientsPage";
import DoctorsPage from "./pages/DoctorsPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import EncountersPage from "./pages/EncountersPage";
import InvoicesPage from "./pages/InvoicesPage";
import PaymentsPage from "./pages/PaymentsPage";
import LabsPage from "./pages/LabsPage";
import PharmacyPage from "./pages/PharmacyPage";
import RolesPage from "./pages/RolesPage";
import SettingsPage from "./pages/SettingsPage";
import { isRouteImplemented } from "./config/navigation";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-sm">Loading session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PlannedModulePage() {
  const { pathname } = useLocation();
  const ready = isRouteImplemented(pathname);
  return (
    <div className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-6 space-y-2">
      <span className="inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">{ready ? "Route Ready" : "Planned Module"}</span>
      <h1 className="text-xl font-semibold text-white">{pathname}</h1>
      <p className="text-sm text-slate-400">This module is registered in the navigation registry, while its backend API/view is not implemented yet.</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="patients" element={<PatientsPage />} />
            <Route path="doctors" element={<DoctorsPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="encounters" element={<EncountersPage />} />
            <Route path="invoices" element={<InvoicesPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="departments" element={<DepartmentsPage />} />
            <Route path="admissions" element={<AdmissionsPage />} />
            <Route path="/labs" element={<LabsPage />} />
            <Route path="pharmacy" element={<PharmacyPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<PlannedModulePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}