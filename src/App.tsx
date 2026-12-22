import {
  BrowserRouter,
  type Location,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useEffect } from "react";
import { Toaster } from "sonner";

import ChatWidget from "@/components/chat/ChatWidget";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import AuthGuard from "@/components/auth/AuthGuard";
import Home from "@/pages/Home";
import Search from "@/pages/Search";
import MapExplore from "@/pages/MapExplore";
import PropertyDetail from "@/pages/PropertyDetail";
import Favorites from "@/pages/Favorites";
import Dashboard from "@/pages/Dashboard";
import Admin from "@/pages/Admin";
import SellerDashboard from "@/pages/SellerDashboard";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { usePropertyStore } from "@/store/propertyStore";

function AppLayout() {
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();
  const isAdmin = isAuthenticated && user?.role === "admin";
  const isLoginPage = location.pathname === "/login";
  const showShell = isAuthenticated || !isLoginPage;
  const showFooter = showShell && location.pathname !== "/map";

  useEffect(() => {
    const unsubProps = usePropertyStore.getState().startRealtimeSync();
    const unsubAuth = useAuthStore.getState().startRealtimeSync();
    const unsubNotif = useNotificationStore.getState().startRealtimeSync();

    const onStorage = (event: StorageEvent) => {
      if (event.key === "auth") {
        useAuthStore.persist.rehydrate();
      } else if (event.key === "nestiq-properties") {
        usePropertyStore.persist.rehydrate();
      } else if (event.key === "nestiq-notifications") {
        useNotificationStore.persist.rehydrate();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsubProps();
      unsubAuth();
      unsubNotif();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.innerWidth > 1024) return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname, location.search]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      {showShell ? <Header /> : null}
      <main className="relative flex-1 pb-24 lg:pb-0">
        <Routes location={location}>
          <Route
            path="/"
            element={
              <AuthGuard>
                {isAdmin ? <Navigate to="/admin" replace /> : <Home />}
              </AuthGuard>
            }
          />
          <Route
            path="/search"
            element={
              <AuthGuard>
                <Search />
              </AuthGuard>
            }
          />
          <Route
            path="/map"
            element={
              <AuthGuard>
                <MapExplore />
              </AuthGuard>
            }
          />
          <Route
            path="/property/:id"
            element={
              <AuthGuard>
                <PropertyDetail />
              </AuthGuard>
            }
          />
          <Route
            path="/favorites"
            element={
              <AuthGuard>
                <Favorites />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard"
            element={
              <AuthGuard>
                <Dashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/seller/*"
            element={
              <AuthGuard>
                <SellerDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/admin"
            element={
              <AuthGuard requireAdmin>
                <Admin />
              </AuthGuard>
            }
          />
          <Route path="/admin/login" element={<Login />} />
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                <Navigate to={isAdmin ? "/admin" : "/"} replace />
              ) : (
                <Login />
              )
            }
          />
          <Route path="/404" element={<NotFound />} />
          <Route
            path="*"
            element={
              <Navigate to={isAuthenticated ? "/404" : "/login"} replace />
            }
          />
        </Routes>
      </main>
      {showFooter ? <Footer /> : null}
      {showShell ? <MobileNav /> : null}
      {showShell ? <ChatWidget /> : null}
      <Toaster richColors closeButton position="top-right" />
    </div>
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL;

  return (
    <BrowserRouter basename={basename}>
      <AppLayout />
    </BrowserRouter>
  );
}
