import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, EmptyState, Icon, IdentityMark, Modal, Tag } from '../../components/ui';
import { useExperience } from '../../context/ExperienceContext';
import type { Person } from '../../types';

export function DiscoveryPage() {
  const { user, discoverable, store, reactTo, blockUser, reportUser, notify } = useExperience();
  const navigate = useNavigate();
  const [commentOpen, setCommentOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [comment, setComment] = useState('');
  const [safetyKind, setSafetyKind] = useState<'block' | 'report'>('report');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [matched, setMatched] = useState<Person | null>(null);
  const candidates = discoverable;
  const active = candidates[0];
  const react = async (
    type: "LIKE" | "PASS",
    answerId?: string,
    body?: string
  ) => {
    if (!active) return;

    try {
      // Registrar la reacción en el backend.
      const outcome = await reactTo({
        personId: active.id,
        type,
        ...(answerId ? { answerId } : {}),
        ...(body ? { comment: body } : {}),
      });

      // Si existe interés mutuo, mostrar el match.
      if (outcome.isMatch) {
        setMatched(outcome.person);
      }

      // Limpiar el formulario después de guardar.
      setCommentOpen(false);
      setSelectedAnswer("");
      setComment("");
    } catch (err) {
      notify(
        "No se pudo registrar la reacción",
        err instanceof Error ? err.message : "Inténtalo de nuevo.",
        "warning"
      );
    }
  };

  const submitSafety = async () => {
    if (!active) return;

    try {
      if (safetyKind === "block") {
        // Guardar el bloqueo en el backend.
        await blockUser(active.id);
      } else {
        if (!reason.trim()) {
          notify(
            "Selecciona un motivo",
            "Debes indicar por qué deseas reportar este perfil.",
            "warning"
          );
          return;
        }

        // Enviar el reporte al backend.
        await reportUser(active.id, reason, details);
      }

      // Cerrar el modal cuando el servidor confirme.
      setSafetyOpen(false);
      setReason("");
      setDetails("");
    } catch (err) {
      notify(
        "No se pudo completar la acción",
        err instanceof Error ? err.message : "Inténtalo nuevamente.",
        "warning"
      );
    }
  };
  return <div className="discovery-page">
    <div className="page-heading flex justify-between items-center gap-[28px] mb-[44px]">
      <div>
        <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> TU SIGUIENTE CAPÍTULO</span>
        <h1>Descubre lo que <em>no se ve.</em>
        </h1>
        <p>Una historia a la vez. Lee con calma y conecta a partir de lo que cada persona comparte.</p>
      </div>
      <div className="heading-aside min-w-[175px] grid gap-[5px] p-[22px_24px] rounded-[16px] bg-[color:#eee9f2] text-[color:#7e5a85]">
        <Icon name="quote" size={18} />
        <strong>{candidates.length} historias</strong>
        <span>por descubrir</span>
      </div>
    </div>
    {store.discoveryPaused ? <EmptyState icon="pause" title="Tomaste una pausa" description="El descubrimiento está pausado desde tus ajustes. Vuelve a activarlo cuando quieras continuar." action={<Link className="button button-dark rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--ink)] text-[color:white]" to="/ajustes">Ir a ajustes <Icon name="arrow-right" size={17} />
    </Link>} /> : !active ? <EmptyState icon="quote" title="Llegaste al final... por ahora." description="Por ahora no hay más perfiles que cumplan tus preferencias. Puedes revisar tus preferencias de búsqueda." action={<div className="empty-actions flex justify-center gap-[11px] flex-wrap">
      <Link to="/onboarding?edit=1&step=4&from=descubrir" className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]">
        <Icon name="sliders" size={18} /> Mis preferencias</Link>
    </div>} /> : <div className="discovery-layout grid grid-cols-[minmax(0,1fr)_285px] gap-[25px] items-start">
      <section className="discovery-card bg-[color:#fffdfb] rounded-[24px] shadow-[var(--shadow)] overflow-hidden" key={active.id}>
        <div className="discovery-card-top p-[30px_36px] flex items-start justify-between gap-[15px]">
          <div className="discovery-profile-heading flex gap-[23px] items-center">
            <IdentityMark person={active} size="large" />
            <div>
              <span className="profile-overline text-[9px] text-[color:#a2797c] tracking-[.19em] font-[850]">UNA HISTORIA POR CONOCER</span>
              <h2>{active.alias}<span>, {active.age}</span>
              </h2>
              <p>
                <Icon name="globe" size={16} />{active.city} <span>·</span> {active.relationshipType}</p>
            </div>
          </div>
          <button className="icon-button w-[39px] h-[39px] rounded-[12px] bg-[color:#fffdfb] grid place-items-center text-[color:#817780]" onClick={() => setSafetyOpen(true)} aria-label="Opciones de seguridad">
            <Icon name="shield" size={20} />
          </button>
        </div>
        <div className="discovery-story">
          <span className="story-title inline-flex items-center gap-[9px] text-[10px] tracking-[.12em] font-[800] text-[color:#a15f4d]">
            <Icon name="book" size={18} /> SU HISTORIA</span>
          <p>{active.bio}</p>
        </div>
        <div className="discovery-interests pt-[21px]">
          <span className="story-title inline-flex items-center gap-[9px] text-[10px] tracking-[.12em] font-[800] text-[color:#a15f4d]">
            <Icon name="quote" size={18} /> PEQUEÑOS UNIVERSOS</span>
          <div className="tags-row flex flex-wrap gap-[8px]">{active.interests.map(interest =>
            <Tag key={interest}>{interest}</Tag>)}</div>
        </div>
        <div className="discovery-answers pt-[28px] pb-[26px]">
          <div className="answer-section-title flex justify-between items-center gap-[10px] mb-[15px]">
            <span className="story-title inline-flex items-center gap-[9px] text-[10px] tracking-[.12em] font-[800] text-[color:#a15f4d]">
              <Icon name="quote" size={18} /> ENTRE LÍNEAS</span>
            <span>Respuestas que cuentan</span>
          </div>{active.answers.map((answer, i) =>
            <div className="discovery-answer grid grid-cols-[26px_1fr_36px] gap-[12px] p-[18px_0]" key={answer.id}>
              <span className="answer-num text-[color:#d8a18a]">0{i + 1}</span>
              <div>
                <h3>{answer.prompt}</h3>
                <p>“{answer.answer}”</p>
              </div>
              <button type="button" title="Comentar esta respuesta" className="answer-heart h-[34px] w-[34px] grid place-items-center bg-[color:#fff5ee] text-[color:#b46e52] rounded-[11px]" onClick={() => { setSelectedAnswer(answer.id); setCommentOpen(true); }} aria-label={`Comentar respuesta: ${answer.prompt}`}>
                <Icon name="message" size={18} />
              </button>
            </div>)}</div>
        <div className="discovery-actions grid grid-cols-[1fr_1.15fr_1.4fr] gap-[11px] p-[22px_36px] bg-[color:#fbf6f3]">
          <button type="button" className="action-pass bg-[color:#fff] text-[color:#605560]" onClick={() => react('PASS')}>
            <Icon name="x" size={23} /> Pasar</button>
          <button type="button" className="action-comment bg-[color:#fff7f2] text-[color:#ac674d]" onClick={() => { setSelectedAnswer(active.answers[0]?.id ?? ''); setCommentOpen(true); }}>
            <Icon name="message" size={20} /> Comentar</button>
          <button type="button" className="action-like bg-[color:#f08b69] text-[color:#231b23]" onClick={() => react('LIKE')}>
            <Icon name="heart" size={21} /> Me interesa</button>
        </div>
      </section>
      <aside className="discovery-sidebar grid gap-[17px]">
        <div className="insight-card p-[30px] bg-[color:#2b2131] rounded-[21px] text-[color:#f7eff2] overflow-hidden relative">
          <div className="insight-icon text-[75px] text-[color:#e99a86] leading-[1] m-[0_0_13px]">“</div>
          <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">UNA CONEXIÓN DIFERENTE</span>
          <h3>Las palabras también pueden hacer latir el corazón.</h3>
          <p>Si algo te hizo detenerte, puedes darle like a una respuesta concreta y comenzar desde ahí.</p>
          <div className="insight-footer pt-[19px] flex justify-between items-center text-[color:#bfa1ae] text-[9px] font-[800] tracking-[.12em] mt-[22px]">SIN FOTOS. CON INTENCIÓN. <Icon name="heart" size={17} />
          </div>
        </div>
        <div className="profile-tip-card rounded-[16px] bg-[color:#fffdf9] p-[20px] flex gap-[12px] text-[color:#b88572]">
          <Icon name="shield" size={23} />
          <div>
            <strong>Tu espacio, tus límites.</strong>
            <p>Puedes reportar o bloquear cualquier perfil. El respeto siempre va primero.</p>
          </div>
        </div>
        <Link className="discover-pref-link flex items-center gap-[10px] bg-[color:#f0eae7] p-[16px] rounded-[13px] text-[color:#7c6674] text-[12px] font-[700]" to="/onboarding?edit=1&step=4&from=descubrir">
          <Icon name="sliders" size={19} /> Ajustar mis preferencias <Icon name="arrow-up-right" size={17} />
        </Link>
      </aside>
    </div>}
    {commentOpen && active && <Modal title="Una conversación empieza aquí" onClose={() => setCommentOpen(false)} footer={<>
      <button className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]" onClick={() => setCommentOpen(false)}>Cancelar</button>
      <button className="button button-accent rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--accent)] text-[color:#1f1516] shadow-[0_9px_23px_#ed775020]" disabled={!selectedAnswer || comment.trim().length === 0 || comment.trim().length > 500} onClick={() => react('LIKE', selectedAnswer, comment.trim())}>Dar like con comentario <Icon name="heart" size={17} />
      </button>
    </>}>
      <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">Elige las palabras de {active.alias} que te llamaron la atención y deja un comentario. La reacción será un LIKE.</p>
      <div className="quote-choices grid gap-[9px] max-h-[310px] overflow-y-auto mb-[23px]">{active.answers.map(answer =>
        <button type="button" key={answer.id} className={`quote-choice ${selectedAnswer === answer.id ? 'quote-choice-active' : ''}`} onClick={() => setSelectedAnswer(answer.id)}>
          <span>{answer.prompt}</span>
          <strong>“{answer.answer}”</strong>
          <i>{selectedAnswer === answer.id ? <Icon name="check-circle" size={18} /> : <Icon name="plus" size={18} />}</i>
        </button>)}</div>
      <label className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]" htmlFor="first-comment">Tu comentario</label>
      <textarea className="field-textarea resize-y min-h-[115px] leading-[1.6]" id="first-comment" maxLength={500} rows={3} placeholder="Me hizo sonreír porque…" value={comment} onChange={e => setComment(e.target.value)} />
      <div className="counter-row flex justify-between items-center gap-[10px] text-[color:#9c9197] text-[10.5px]">
        <span>Un mensaje con intención vale más que cien likes.</span>
        <span>{comment.length}/500</span>
      </div>
    </Modal>}
    {safetyOpen && active && <Modal title={`Tu seguridad con ${active.alias}`} onClose={() => setSafetyOpen(false)} footer={<>
      <button className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]" onClick={() => setSafetyOpen(false)}>Cancelar</button>
      <button className={`button ${safetyKind === 'block' ? 'button-danger' : 'button-accent'}`} disabled={safetyKind === 'report' && !reason} onClick={submitSafety}>{safetyKind === 'block' ? 'Bloquear perfil' : 'Enviar reporte'}</button>
    </>}>
      <div className="segmented safety-segments grid grid-cols-[1fr_1fr] bg-[color:#f2ece9] p-[4px] rounded-[12px] gap-[4px] mb-[20px]">
        <button className={safetyKind === 'report' ? 'selected' : ''} onClick={() => setSafetyKind('report')}>
          <Icon name="flag" size={18} /> Reportar</button>
        <button className={safetyKind === 'block' ? 'selected' : ''} onClick={() => setSafetyKind('block')}>
          <Icon name="ban" size={18} /> Bloquear</button>
      </div>{safetyKind === 'block' ? <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">Al bloquear, esta persona dejará de aparecer en descubrimiento y se ocultarán las conversaciones entre ustedes.</p> : <div className="form-stack flex flex-col gap-[9px]">
        <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">Tu bienestar importa. El reporte se guardará en este navegador durante la integración del servicio de reportes.</p>
        <label className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]" htmlFor="reason">Motivo</label>
        <select id="reason" className="field-input" value={reason} onChange={e => setReason(e.target.value)}>
          <option value="">Selecciona un motivo</option>{['Acoso o comportamiento inapropiado', 'Contenido ofensivo', 'Suplantación o información engañosa', 'Otro motivo'].map(r =>
            <option key={r}>{r}</option>)}</select>
        <label className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]" htmlFor="reason-details">Detalles (opcional)</label>
        <textarea id="reason-details" maxLength={1000} className="field-textarea resize-y min-h-[115px] leading-[1.6]" value={details} onChange={e => setDetails(e.target.value)} />
      </div>}</Modal>}
    {matched && <Modal title="¡Una historia en común!" onClose={() => setMatched(null)} footer={<>
      <button className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]" onClick={() => setMatched(null)}>Seguir explorando</button>
      <button className="button button-accent rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--accent)] text-[color:#1f1516] shadow-[0_9px_23px_#ed775020]" onClick={() => { navigate(`/chat/match-${matched.id}`); setMatched(null); }}>Empezar a conversar <Icon name="arrow-right" size={18} />
      </button>
    </>}>
      <div className="new-match-illustration flex gap-[26px] items-center justify-center p-[24px] bg-[color:#fff1e8] rounded-[15px]">
        <IdentityMark person={matched} size="large" />
        <span>♥</span>
        <div className="my-identity w-[117px] h-[117px] rounded-[31px] grid place-items-center text-[color:#352537]">{user?.profile.alias.slice(0, 1).toUpperCase() || 'T'}</div>
      </div>
      <div className="match-celebration text-center pt-[22px]">
        <Badge accent>INTERÉS MUTUO</Badge>
        <h3>Hay algo entre tú y {matched.alias}.</h3>
        <p>La mejor parte empieza ahora: una conversación sin filtros ni fotografías.</p>
      </div>
    </Modal>}
  </div>;
}
