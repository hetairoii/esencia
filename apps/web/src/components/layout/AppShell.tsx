import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Brand, Icon } from '../ui';
import { useExperience } from '../../context/ExperienceContext';

const nav = [
  { to: '/descubrir', label: 'Descubrir', icon: 'compass' as const },
  { to: '/matches', label: 'Conexiones', icon: 'heart' as const },
  { to: '/perfil', label: 'Mi esencia', icon: 'user' as const },
  { to: '/ajustes', label: 'Ajustes', icon: 'settings' as const },
];

export function AppShell() {
  const { user, visibleMatches, unreadCount, store } = useExperience();
  const location = useLocation();
  const unread = store.notificationsEnabled ? visibleMatches.reduce((total, m) => total + unreadCount(m.id), 0) : 0;
  const name = user?.profile.alias || user?.email.split('@')[0] || 'Tú';
  return <div className="app-shell min-h-[100vh] flex bg-[color:#f8f6f2]">
    <aside className="sidebar w-[265px] bg-[color:#241e27] text-[color:#fff7ef] min-h-[100vh] sticky top-[0] h-[100vh] flex flex-col p-[39px_19px_22px]">
      <div className="sidebar-head p-[0_21px]">
        <Brand light />
        <span className="sidebar-subtitle block text-[11px] text-[color:#ad9ea9] m-[13px_0_63px]">Las personas son historias.</span>
      </div>
      <div className="sidebar-section-title text-[color:#90848f] tracking-[.18em] text-[9px] font-[800] p-[0_21px] mb-[18px]">TU UNIVERSO</div>
      <nav className="side-nav flex flex-col gap-[8px]" aria-label="Navegación principal">
        {nav.map(item =>
          <NavLink key={item.to} to={item.to} className={({ isActive }) => `side-link ${isActive || (item.to === '/matches' && location.pathname.startsWith('/chat/')) ? 'is-active' : ''}`}>
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
            {item.to === '/matches' && unread > 0 && <span className="nav-count ml-auto bg-[color:#2a1e25] text-[color:white] rounded-[20px] text-[10px] min-w-[21px] h-[21px] grid place-items-center">{unread}</span>}
          </NavLink>)}
      </nav>
      <div className="sidebar-bottom mt-auto">
        <div className="sidebar-note p-[25px_20px] rounded-[17px] mb-[25px]">
          <span className="sidebar-note-symbol text-[31px] leading-[1] text-[color:#f1a88b]" aria-hidden="true">
            <Icon name="message" size={33} />
          </span>
          <p>
            <strong>Primero, las palabras.</strong>
            <br />Aquí cada historia merece ser escuchada.</p>
        </div>
        <div className="sidebar-user flex items-center gap-[10px] p-[15px_6px_0]">
          <div className="sidebar-user-mark">{name.slice(0, 1).toUpperCase()}</div>
          <div>
            <strong>{name}</strong>
            <span>Tu espacio en Esencia</span>
          </div>
          <NavLink to="/ajustes" className="sidebar-gear ml-auto text-[color:#b3a0ae]" aria-label="Abrir ajustes">
            <Icon name="settings" size={18} />
          </NavLink>
        </div>
      </div>
    </aside>
    <div className="shell-main flex-1 min-w-[0] flex flex-col">
      <header className="app-topbar h-[87px] p-[0_clamp(25px,4vw,68px)] flex justify-between items-center bg-[color:#f8f6f2]">
        <span className="breadcrumb text-[10px] tracking-[.17em] text-[color:#8f878f] font-[760] flex items-center gap-[11px]">
          <span className="breadcrumb-dot w-[7px] h-[7px] bg-[color:#e79673] rounded-full" /> TU ESPACIO PARA CONECTAR</span>
        <div className="topbar-actions flex items-center gap-[18px]">
          <span className="app-principle">
            <Icon name="quote" size={14} /> SIN FOTOGRAFÍAS</span>
          <NavLink to="/perfil" className="top-profile h-[39px] w-[39px] text-[18px]" aria-label="Ver mi perfil">{name.slice(0, 1).toUpperCase()}</NavLink>
        </div>
      </header>
      <main className="page-content w-full max-w-[1610px] p-[50px_clamp(25px,4vw,68px)_65px] m-auto flex-1">
        <Outlet />
      </main>
      <footer className="shell-footer flex justify-between p-[22px_clamp(25px,4vw,68px)] text-[11px] text-[color:#a0969e] gap-[15px]">
        <span>Esencia © 2026 · La conexión empieza en una conversación.</span>{import.meta.env.DEV && <NavLink to="/estado">Estado del sistema <Icon name="arrow-up-right" size={13} />
        </NavLink>}</footer>
    </div>
    <nav className="mobile-nav hidden" aria-label="Navegación móvil">
      {nav.map(item =>
        <NavLink key={item.to} to={item.to} className={({ isActive }) => `mobile-nav-link ${isActive || (item.to === '/matches' && location.pathname.startsWith('/chat/')) ? 'is-active' : ''}`}>
          <Icon name={item.icon} size={22} />
          <span>{item.label}</span>{item.to === '/matches' && unread > 0 && <i className="mobile-alert" />}</NavLink>)}
    </nav>
  </div>;
}
