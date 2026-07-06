import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { PublicRoute } from "./components/PublicRoute";
import LoginPage from "./pages/auth/LoginPage";
import SetPasswordPage from "./pages/auth/SetPasswordPage";
import SessionsPage from "./pages/auth/SessionPage";
import { AppShell } from "./components/AppShell";
import DashboardPage from "./pages/dashboard/DashboardPage";
import StoresPage from "./pages/stores/StoresPage";
import StoreDetailPage from './pages/stores/StoreDetailPage'
import SettingsPage from "./pages/settings/SettingsPage";
import CategoriesPage from "./pages/categories/CategoriesPage";
import ProductsPage from "./pages/products/ProductsPage";
import ProductDetailPage from "./pages/products/ProductDetailPage";
import InventoryPage from "./pages/inventory/InventoryPage";
import CustomersPage from "./pages/customer/CustomerPage";
import CustomerDetailPage from "./pages/customer/CustomerDetailPage";
import SalesPage from "./pages/sales/SalesPage";
import CreateSalePage from "./pages/sales/CreateSalePage";
import SaleDetailPage from "./pages/sales/SaleDetailPage";
import ReportsLandingPage from "./pages/reports/ReportsLandingPage";
import ReportDetailPage from "./pages/reports/ReportDetailPage";
import NotificationsPage from "./pages/notifications/NotificationsPage";

function UnauthorizedPage() {
  return <div className="p-8">You do not have permission to view this page.</div>;
}

function NotFoundPage() {
  return <div className="p-8">Page not found.</div>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Public — redirect away if already logged in */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/set-password" element={<SetPasswordPage />} />
      </Route>

      {/* Protected */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />   {/* ✅ both roles, correct location */}
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/sales/new" element={<CreateSalePage />} />
          <Route path="/sales/:id" element={<SaleDetailPage />} />
          <Route path="/reports" element={<ReportsLandingPage />} />
          <Route path="/reports/:key" element={<ReportDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/stores" element={<StoresPage />} />
            <Route path="/stores/:id" element={<StoreDetailPage />} />
          </Route>
        </Route>
      </Route>

      {/* Reachable regardless of auth state — must stay outside ProtectedRoute */}
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;