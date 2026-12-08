import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// 1. Tailwind CSS y estilos compartidos: mantener este orden para preservar la cascada.
import './styles/tailwind.css';
import './styles/design-foundations.css';
import './styles/shared-layout.css';

// 2. Estilos propios de cada vista y de los componentes reutilizables.
import './pages/landing/LandingPage.css';
import './pages/auth/authentication.css';
import './components/layout/AppShell.css';
import './components/ui/shared-widgets.css';
import './pages/onboarding/OnboardingPage.css';
import './pages/discovery/DiscoveryPage.css';
import './pages/matches/MatchesPage.css';
import './pages/chat/ChatPage.css';
import './pages/profile/ProfilePage.css';
import './pages/settings/SettingsPage.css';
import './pages/status/StatusPage.css';

// 3. Responsive, interacciones y animaciones que requieren CSS específico.
// Pendiente: consolidar las últimas reglas globales tras aprobar las diez vistas.
import './styles/responsive-breakpoints.css';
import './styles/editorial.css';
import './styles/interactive-states.css';
import './styles/motion-accessibility.css';
import './components/ui/city-picker-and-identity.css';
import './styles/visual-details.css';
import './pages/landing/landing-interactions.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
