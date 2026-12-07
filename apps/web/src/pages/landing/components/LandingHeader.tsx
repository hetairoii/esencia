import { Link } from "react-router-dom";
import { Brand, Icon } from "../../../components/ui";

export function LandingHeader({ user }: { user: boolean }) {
  return (
    <header className="landing-nav site-container mx-auto h-[101px] flex items-center gap-[36px] relative z-[5]">
      <Brand light />
      <nav>
        <a href="#filosofia">Nuestra esencia</a>
        <a href="#como-funciona">Cómo funciona</a>
        <a href="#cierre">Empezar</a>
      </nav>
      <div className="landing-nav-actions flex items-center gap-[23px]">
        <Link className="nav-login text-[13px] font-[680] text-[color:#f1dfe2]" to="/ingresar">Iniciar sesión</Link>
        <Link className="button button-light button-small rounded-[13px] inline-flex justify-center items-center gap-[12px] font-[750] leading-[1.35] whitespace-nowrap p-[11px_15px] text-[12px] bg-[color:#fff9f0] text-[color:#241b26]" to={user ? '/descubrir' : '/registro'}>
          Empieza tu historia <Icon name="arrow-up-right" size={16} />
        </Link>
      </div>
    </header>
  );
}
