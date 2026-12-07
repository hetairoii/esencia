import { Link } from "react-router-dom";

export function Brand({ light = false }: { light?: boolean }) {
  return <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Esencia, volver al inicio">
    <span className="brand-name">esencia</span>
    <span className="brand-dot text-[color:var(--accent)]">.</span>
  </Link>;
}
