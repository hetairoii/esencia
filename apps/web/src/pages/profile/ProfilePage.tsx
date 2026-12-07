import { Link } from 'react-router-dom';
import { Badge, Icon, Tag } from '../../components/ui';
import { useExperience } from '../../context/ExperienceContext';
import { PROMPTS } from '../../data/sampleProfiles';

const labels: Record<string, string> = { relacion_seria: 'Una relación seria', conocer_personas: 'Conocer personas sin prisa', amistad: 'Amistad y conexión', no_lo_se: 'Descubrirlo en el camino', mujer: 'Mujer', hombre: 'Hombre', no_binario: 'No binario', otro: 'Otro', todos: 'Todos los géneros' };
export function ProfilePage() {
  const { user, store } = useExperience();
  if (!user) return null;
  const { profile, preferences } = user;
  const isReady = profile.bio.trim().length >= 300 && profile.answers.filter(a => a.answer.trim()).length >= 3 && Boolean(preferences);
  return <div className="profile-page">
    <div className="page-heading flex justify-between items-center gap-[28px] mb-[44px]">
      <div>
        <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> TU HISTORIA, TUS PALABRAS</span>
        <h1>Tu esencia, <em>sin filtros.</em>
        </h1>
        <p>Así es como otras personas conocerían tu mundo, sin necesidad de una fotografía.</p>
      </div>
      <Link to="/onboarding?edit=1" className="button button-dark rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--ink)] text-[color:white]">
        <Icon name="edit" size={17} /> Editar mi perfil</Link>
    </div>
    <div className="profile-layout grid grid-cols-[minmax(0,1fr)_300px] gap-[22px]">
      <section className="my-profile-card bg-[color:#fffdfb] rounded-[24px] p-[35px_40px] shadow-[var(--shadow)]">
        <div className="my-profile-top flex items-center gap-[24px]">
          <div className="my-profile-mark relative w-[112px] h-[112px] flex-none grid place-items-center rounded-[28px] text-[color:#392238] overflow-hidden">
            <span>“</span>{profile.alias.slice(0, 1).toUpperCase() || 'T'}</div>
          <div className="my-profile-info">
            <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">ASÍ ME PRESENTO</span>
            <h2>{profile.alias || 'Sin alias aún'}</h2>
            <p>
              <Icon name="globe" size={16} /> {profile.city} · {labels[profile.relationshipType] || profile.relationshipType}</p>
          </div>
        </div>
        <div className="my-profile-divider h-[1px] bg-[color:#efe7e2] m-[30px_0]" />
        <span className="story-title inline-flex items-center gap-[9px] text-[10px] tracking-[.12em] font-[800] text-[color:#a15f4d]">
          <Icon name="book" size={18} /> MI HISTORIA</span>
        <p className="my-profile-bio leading-[1.95] text-[color:#524950] text-[14px] m-[15px_0_0]">{profile.bio || 'Todavía no has escrito tu biografía.'}</p>
        <div className="my-profile-divider h-[1px] bg-[color:#efe7e2] m-[30px_0]" />
        <span className="story-title inline-flex items-center gap-[9px] text-[10px] tracking-[.12em] font-[800] text-[color:#a15f4d]">
          <Icon name="quote" size={18} /> MIS PEQUEÑOS UNIVERSOS</span>
        <div className="tags-row flex flex-wrap gap-[8px]">{profile.interests.map(i =>
          <Tag key={i}>{i}</Tag>)}</div>
        <div className="my-profile-divider h-[1px] bg-[color:#efe7e2] m-[30px_0]" />
        <span className="story-title inline-flex items-center gap-[9px] text-[10px] tracking-[.12em] font-[800] text-[color:#a15f4d]">
          <Icon name="quote" size={18} /> ENTRE LÍNEAS</span>
        <div className="profile-answers mt-[11px]">{profile.answers.filter(a => a.answer.trim()).map(a =>
          <div className="profile-answer p-[17px_0]" key={a.promptId}>
            <h3>{PROMPTS.find(p => p.id === a.promptId)?.text || 'Una pregunta especial'}</h3>
            <p>“{a.answer}”</p>
          </div>)}</div>
      </section>
      <aside className="profile-info-sidebar grid gap-[16px]">
        <div className="profile-status-card bg-[color:#eae8f1]">
          <div className="profile-status-head flex items-start gap-[10px] text-[color:#7d608a] font-[780] text-[13px]">
            <Icon name={isReady ? 'check-circle' : 'alert'} size={23} />
            <span>{isReady ? 'Lista para descubrir' : 'Tu perfil necesita detalles'}</span>
          </div>
          <p>{isReady ? 'Con tu biografía, respuestas y preferencias, tu esencia cumple los requisitos para participar en el descubrimiento.' : 'Completa los requisitos de tu perfil para ser descubrible.'}</p>
          <Badge accent>{store.discoveryPaused ? 'DESCUBRIMIENTO EN PAUSA' : isReady ? 'PERFIL COMPLETO' : 'PERFIL INCOMPLETO'}</Badge>
        </div>
        <div className="preference-card">
          <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">MIS PREFERENCIAS</span>
          <h3>A quién te gustaría conocer</h3>
          <div className="preference-row flex items-center gap-[9px] p-[13px_0] text-[color:#958893] text-[11px]">
            <Icon name="calendar" size={18} />
            <span>Edades</span>
            <strong>{preferences.minAge}–{preferences.maxAge}</strong>
          </div>
          <div className="preference-row flex items-center gap-[9px] p-[13px_0] text-[color:#958893] text-[11px]">
            <Icon name="globe" size={18} />
            <span>Ciudad</span>
            <strong>{preferences.city}</strong>
          </div>
          <div className="preference-row flex items-center gap-[9px] p-[13px_0] text-[color:#958893] text-[11px]">
            <Icon name="users" size={18} />
            <span>Género</span>
            <strong>{labels[preferences.lookingForGender] || preferences.lookingForGender}</strong>
          </div>
          <Link to="/onboarding?edit=1" className="preference-edit flex items-center justify-between text-[color:#a96e56] text-[12px] font-[770] mt-[17px]">Cambiar preferencias <Icon name="arrow-up-right" size={17} />
          </Link>
        </div>
        <div className="profile-side-quote rounded-[18px] p-[30px] bg-[color:#2e2630] text-[color:#fff4ef]">“Las mejores partes de ti no caben en una imagen.”<span>— Esencia</span>
        </div>
      </aside>
    </div>
  </div>;
}
