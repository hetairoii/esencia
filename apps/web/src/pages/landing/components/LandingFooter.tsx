
import { Brand } from "../../../components/ui";
import { Link } from "react-router-dom";

export function LandingFooter({
  user,
}: {
  user: boolean;
}) {
  return (
    <footer className="landing-footer site-container mx-auto min-h-[120px] flex items-center justify-between gap-[20px] text-[color:#a99ba7] text-[12px]">
      <div className="footer-brand-block">
        <Brand light />
        <p>Conecta por lo que dices, no por cómo te ves.</p>
      </div>

      <div className="footer-links-block">
        <span className="footer-title">Explorar</span>

        {user ? (
          <>
            <Link to="/descubrir">Mi espacio</Link>
            <Link to="/ajustes">Ajustes</Link>
          </>
        ) : (
          <>
            <Link to="/registro">Crear cuenta</Link>
            <Link to="/ingresar">Iniciar sesión</Link>
          </>
        )}

        <a href="#como-funciona">Cómo funciona</a>
      </div>

      <div className="footer-links-block">
        <span className="footer-title">Principios</span>
        <span>Sin fotografías</span>
        <span>Mayores de 18 años</span>
        <span>Conversaciones con intención</span>
      </div>

      <div className="footer-meta-block">
        <span className="footer-title">Esencia</span>
        <p>
          Hecho para personas que quieren leer antes de decidir.
        </p>
        <small>Esencia · 2026</small>
      </div>
    </footer>
  );
}
