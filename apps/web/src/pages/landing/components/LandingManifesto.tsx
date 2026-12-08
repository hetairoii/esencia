import { Icon } from "../../../components/ui";

export function LandingManifesto() {
  return (
    <section className="manifesto bg-[color:#f6eee7] text-[color:var(--ink)] p-[110px_0]" id="filosofia">
      <div className="site-container manifesto-grid mx-auto grid grid-cols-[1.25fr_.75fr] gap-[110px] items-end">
        <div>
          <div className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
            <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> UNA IDEA DIFERENTE</div>
          <h2>Las personas son<br />
            <em>mucho más</em> que<br />una primera impresión.</h2>
        </div>
        <div className="manifesto-right">
          <p>Esencia cambia el primer vistazo por la primera conversación. Aquí tu personalidad no está escondida detrás de una foto: es lo que abre la puerta.</p>
          <div className="manifesto-pill flex items-center gap-[12px] font-[700] text-[12px] pt-[21px]">
            <Icon name="quote" size={20} /> Conecta por lo que dices, no por cómo te ves.</div>
        </div>
      </div>
    </section>
  );
}
