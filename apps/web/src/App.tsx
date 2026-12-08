import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ExperienceProvider, useExperience } from './context/ExperienceContext';
import { AppShell } from './components/layout/AppShell';
import { ToastStack } from './components/ui';

import { LandingPage } from './pages/landing/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { OnboardingPage } from './pages/onboarding/OnboardingPage';
import { DiscoveryPage } from './pages/discovery/DiscoveryPage';
import { MatchesPage } from './pages/matches/MatchesPage';
import { ChatPage } from './pages/chat/ChatPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { StatusPage } from './pages/status/StatusPage';

/** Protege la navegación del prototipo. La autorización real corresponde a la API. */

function ProtectedRoute() {
  const { user, initializing } = useExperience();
  const location = useLocation();

  if (initializing) {
    return (
      <div role="status" className="min-h-screen grid place-items-center">
        Cargando tu sesión...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/ingresar"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (!user.onboardingComplete && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}


/** Redirige las rutas inexistentes según el estado del usuario local. */

function UnknownRouteRedirect() {
  const { user, initializing } = useExperience();

  if (initializing) {
    return (
      <div role="status" className="min-h-screen grid place-items-center">
        Cargando tu sesión...
      </div>
    );
  }

  const destination = !user
    ? "/"
    : user.onboardingComplete
      ? "/descubrir"
      : "/onboarding";

  return <Navigate to={destination} replace />;
}


function ApplicationRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/ingresar" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />

      {/* Diagnóstico técnico solo en desarrollo: no se presenta como sección pública. */}
      {import.meta.env.DEV && <Route path="/estado" element={<StatusPage />} />}

      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<AppShell />}>
          <Route path="/descubrir" element={<DiscoveryPage />} />
          <Route path="/matches" element={<MatchesPage />} />
          <Route path="/chat/:matchId" element={<ChatPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/ajustes" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<UnknownRouteRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ExperienceProvider>
        <ApplicationRoutes />
        <ToastStack />
      </ExperienceProvider>
    </BrowserRouter>
  );
}
