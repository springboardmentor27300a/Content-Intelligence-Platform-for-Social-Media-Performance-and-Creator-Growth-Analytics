import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import AdminUsers from "./pages/AdminUsers";
import Analytics from "./pages/Analytics";
import Monetization from "./pages/Monetization";
import Workspace from "./pages/Workspace";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-message">Loading…</div>;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<HomeRedirect />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />

        <Route element={<ProtectedRoute allowedRoles={["creator"]} />}>
          <Route path="/analytics" element={<Navigate to="/analytics/overview" replace />} />
          <Route path="/analytics/:section" element={<Analytics />} />
          <Route path="/monetization" element={<Monetization />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["agency", "marketing_team"]} />}>
          <Route path="/workspace" element={<Workspace />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["administrator"]} />}>
          <Route path="/admin/users" element={<AdminUsers />} />
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<HomeRedirect />} />
  </Routes>;
}
