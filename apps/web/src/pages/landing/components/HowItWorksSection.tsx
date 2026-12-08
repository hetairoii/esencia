import { Icon } from "../../../components/ui";

export function HowItWorksSection() {
  return (
    <section className="how-section site-container mx-auto py-[120px]" id="como-funciona">
      <div className="how-title text-center">
        <div className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> TAN SENCILLO COMO SER TÚ</div>
        <h2>Tres pasos.<br />
          <em>Infinitas historias.</em>
        </h2>
      </div>
      <div className="how-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[18px]">
        <article className="how-card bg-[color:#25202a] p-[36px] rounded-[22px] relative min-h-[285px]">
          <span className="how-num absolute right-[25px] top-[24px] text-[color:#af8a98]">01</span>
          <div className="how-icon h-[55px] w-[55px] rounded-[16px] grid place-items-center bg-[color:#e8a88e20] text-[color:#f5a989] mb-[55px]">
            <Icon name="book" size={34} />
          </div>
          <h3>Cuenta quién eres</h3>
          <p>Escribe una biografía, elige tus intereses y responde preguntas que sí dicen algo sobre ti.</p>
        </article>
        <article className="how-card bg-[color:#25202a] p-[36px] rounded-[22px] relative min-h-[285px]">
          <span className="how-num absolute right-[25px] top-[24px] text-[color:#af8a98]">02</span>
          <div className="how-icon h-[55px] w-[55px] rounded-[16px] grid place-items-center bg-[color:#e8a88e20] text-[color:#f5a989] mb-[55px]">
            <Icon name="compass" size={34} />
          </div>
          <h3>Lee entre líneas</h3>
          <p>Descubre historias una por una. Da un like a alguien o comenta una respuesta que te hizo detenerte.</p>
        </article>
        <article className="how-card bg-[color:#25202a] p-[36px] rounded-[22px] relative min-h-[285px]">
          <span className="how-num absolute right-[25px] top-[24px] text-[color:#af8a98]">03</span>
          <div className="how-icon h-[55px] w-[55px] rounded-[16px] grid place-items-center bg-[color:#e8a88e20] text-[color:#f5a989] mb-[55px]">
            <Icon name="message" size={34} />
          </div>
          <h3>Deja que pase</h3>
          <p>Cuando el interés es mutuo, comienza una conversación sin la presión de las apariencias.</p>
        </article>
      </div>
    </section>
  );
}
