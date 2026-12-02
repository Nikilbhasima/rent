import { Navigate, Route, Routes } from "react-router";
import { homePath, useAuth } from "./auth/AuthContext";
import Layout from "./components/Layout";
import RoleRoute from "./components/RoleRoute";
import TenantLayout from "./components/TenantLayout";
import AddPropertyPage from "./pages/AddPropertyPage";
import AssignRoomsPage from "./pages/AssignRoomsPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import FlatRoomsPage from "./pages/FlatRoomsPage";
import HouseFlatsPage from "./pages/HouseFlatsPage";
import HousesPage from "./pages/HousesPage";
import LoginPage from "./pages/LoginPage";
import PricesPage from "./pages/PricesPage";
import TenantsPage from "./pages/TenantsPage";
import TenantPaymentsPage from "./pages/TenantPaymentsPage";
import TenantRoomPage from "./pages/TenantRoomPage";
import TenantProfilePage from "./pages/TenantProfilePage";
import MembersPage from "./pages/MembersPage";
import ComplaintsPage from "./pages/ComplaintsPage";
import TenantComplaintsPage from "./pages/TenantComplaintsPage";
import RulesPage from "./pages/RulesPage";
import TenantRulesPage from "./pages/TenantRulesPage";
function HomeRedirect() {
  const { session } = useAuth();
  return <Navigate to={session ? homePath(session) : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RoleRoute role="owner" />}>
        <Route element={<Layout />}>
          <Route path="/houses" element={<HousesPage />} />
          <Route path="/houses/:houseId" element={<HouseFlatsPage />} />
          <Route path="/houses/:houseId/flats/:flatId" element={<FlatRoomsPage />} />
          <Route path="/add" element={<AddPropertyPage />} />
          <Route path="/prices" element={<PricesPage />} />
          <Route path="/assign" element={<AssignRoomsPage />} />
          <Route path="/tenants" element={<TenantsPage />} />
          <Route path="/complaints" element={<ComplaintsPage />} />
          <Route path="/rules" element={<RulesPage />} />
        </Route>
      </Route>

      <Route element={<RoleRoute role="tenant" />}>
          <Route element={<TenantLayout />}>
          <Route path="/tenant" element={<TenantRoomPage />} />
          <Route path="/tenant/payments" element={<TenantPaymentsPage />} />
          <Route path="/tenant/password" element={<ChangePasswordPage />} />
          <Route path="/tenant/password" element={<ChangePasswordPage />} />
          <Route path="/tenant/profile" element={<TenantProfilePage />} />
          <Route path="/tenant/members" element={<MembersPage />} />
          <Route path="/tenant/complaints" element={<TenantComplaintsPage />} />
          <Route path="/tenant/rules" element={<TenantRulesPage />} />
        </Route>
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}