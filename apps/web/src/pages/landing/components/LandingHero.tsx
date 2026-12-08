import { Link } from "react-router-dom";
import { Icon } from "../../../components/ui";
import type { LandingInterest } from "../types";
import { landingStories } from "../landingStories";

interface LandingHeroProps {
  user: boolean;
  activeInterest: LandingInterest | null;
  onInterestChange: (interest: LandingInterest | null) => void;
}

export function LandingHero({ user, activeInterest, onInterestChange }: LandingHeroProps) {
  const story = landingStories[activeInterest ?? "conversaciones"];
  return (
    <section className="hero site-container mx-auto min-h-[675px] grid grid-cols-[1.07fr_.93fr] gap-[22px] items-center pt-[25px] pb-[105px] relative">
      <div className="hero-copy z-[2]">
        <div className="eyebrow light-eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#fac0a9]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> UNA NUEVA FORMA DE ENCONTRARSE</div>
        <h1>Primero,<br />
          <em>tu esencia.</em>
          <br />Después, todo<br />lo demás<span className="hero-dot text-[color:var(--accent)]">.</span>
        </h1>
        <p>Esencia abre la puerta a conexiones que nacen de lo que escribes, de cómo piensas y de lo que te mueve. Aquí no gana la foto más rápida, sino la historia que despierta curiosidad.</p>
        <div className="hero-actions flex gap-[12px] flex-wrap">
          <Link className="button button-accent button-large inline-flex justify-center items-center gap-[12px] font-[750] leading-[1.35] whitespace-nowrap p-[17px_22px] text-[14px] rounded-[14px] bg-[color:var(--accent)] text-[color:#1f1516] shadow-[0_9px_23px_#ed775020]" to={user ? '/descubrir' : '/registro'}>
  {user ? "Continuar mi historia" : "Empieza tu historia"}
  <Icon name="arrow-up-right" size={19} />
          </Link>
        </div>
        <div className="hero-trust flex gap-[26px] mt-[38px] text-[color:#d4c3ca] text-[12px]">
          <span>
            <Icon name="check-circle" size={16} /> Sin fotos de perfil</span>
          <span>
            <Icon name="check-circle" size={16} /> Conversaciones con intención</span>
        </div>
      </div>
      <div className="hero-art min-h-[575px] relative isolate" aria-label="Composición abstracta con palabras y tarjetas de conversaciones">
        <div className="hero-orbit orbit-one absolute rounded-full aspect-square inset-[7%_9%_12%]" />
        <div className="hero-orbit orbit-two absolute rounded-full aspect-square inset-[15%_1%_3%] border-[color:#edb08c22]" />
        <div className="hero-orbit orbit-three absolute rounded-full aspect-square inset-[25%_18%_21%] border-[color:#a6a0d83c]" />
        <div className="floating-paper floating-paper-a absolute rounded-[20px] shadow-[0_27px_75px_#10091080] w-[320px] min-h-[280px] bg-[color:#fff9ed] text-[color:#2b2530] top-[20%] left-[12%] p-[32px_30px] z-[2]">
          <span className="paper-kicker block text-[10px] tracking-[.15em] font-[800] text-[color:#a36457] mb-[28px]">01 / ALGO EN COMÚN</span>
          <span className="paper-quote tracking-[-.035em] block" aria-live="polite">
            {story.heroQuote}
          </span>
          <span className="paper-author block mt-[23px] text-[12px] text-[#8c7c7e]">
            — {story.heroCaption}
          </span>
          <div className="paper-stamp absolute right-[20px] bottom-[11px] text-[60px] text-[color:#df8466]" aria-hidden="true">“</div>
        </div>
        <div
          className={`floating-paper floating-paper-b interest-card ${activeInterest ? `interest-active-${activeInterest}` : ''}`}
          onMouseLeave={() => onInterestChange(null)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              onInterestChange(null);
            }
          }}
        >
          <span className="paper-kicker block text-[10px] tracking-[.15em] font-[800] text-[color:#a36457] mb-[28px]">ESENCIA EN COMÚN</span>
          <button
            type="button"
            className="float-interest interest-cine inline-block p-[7px_10px] rounded-[18px] m-[3px] text-[12px] font-[650]"
            onMouseEnter={() => onInterestChange('cine')}
            onFocus={() => onInterestChange('cine')}
            onClick={() => onInterestChange('cine')}
            aria-pressed={activeInterest === 'cine'}
          >
            Cine
          </button>

          <button
            type="button"
            className="float-interest interest-cafe inline-block p-[7px_10px] rounded-[18px] m-[3px] text-[12px] font-[650]"
            onMouseEnter={() => onInterestChange('cafe')}
            onFocus={() => onInterestChange('cafe')}
            onClick={() => onInterestChange('cafe')}
            aria-pressed={activeInterest === 'cafe'}
          >
            Café
          </button>

          <button
            type="button"
            className="float-interest interest-conversaciones inline-block p-[7px_10px] rounded-[18px] m-[3px] text-[12px] font-[650]"
            onMouseEnter={() => onInterestChange('conversaciones')}
            onFocus={() => onInterestChange('conversaciones')}
            onClick={() => onInterestChange('conversaciones')}
            aria-pressed={activeInterest === 'conversaciones'}
          >
            Conversaciones largas
          </button>
          <small className="interest-card-note">Pasa el cursor y descubre qué los acerca.</small>
        </div>
        <div className="floating-paper floating-paper-c absolute rounded-[20px] shadow-[0_27px_75px_#10091080] bg-[color:#ef8662] text-[color:#321c25] right-[0] bottom-[9%] w-[244px] p-[20px_25px] z-[4] grid gap-[5px]">
          <span className="float-heart">♥</span>
          <span>Hay conexión.</span>
          <small>Empiecen a escribir su historia.</small>
        </div>
        <span className="hero-art-caption absolute bottom-[0] left-[13%] text-[color:#af96a2] tracking-[.19em] text-[9px] font-[850]">NO NECESITAS UNA FOTO PARA SENTIR ALGO.</span>
      </div>
    </section>
  );
}
