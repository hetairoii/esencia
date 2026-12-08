
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  EmptyState,
  Icon,
  IdentityMark,
  Modal,
} from '../../components/ui';

import { useExperience } from '../../context/ExperienceContext';

const timeOf = (iso: string) =>
  new Intl.DateTimeFormat('es', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));

export function ChatPage() {
  const { matchId } = useParams<{ matchId: string }>();

  const {
    visibleMatches,
    getMessages,
    unreadCount,
    sendMessage,
    loadMessages,
    markRead,
    blockUser,
    reportUser,
    people,
    notify,
    socketConnectionVersion,
  } = useExperience();

  const navigate = useNavigate();

  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [options, setOptions] = useState(false);

  const [action, setAction] =
    useState<'block' | 'report'>('report');

  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  const scrollArea = useRef<HTMLDivElement | null>(null);

  const match = visibleMatches.find(
    m => m.id === matchId,
  );

  const person = people.find(
    p => p.id === match?.personId,
  );

  const messages = matchId
    ? getMessages(matchId)
    : [];

  /**
   * Recuperar historial REST al abrir el chat
   * o cuando Socket.IO vuelve a conectarse.
   *
   * No se utiliza polling periódico.
   */
  useEffect(() => {
    if (!matchId) return;

    let active = true;

    void loadMessages(matchId)
      .then(() => {
        if (active) {
          void markRead(matchId).catch(() => {});
        }
      })
      .catch(err => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar el chat.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [
    matchId,
    loadMessages,
    markRead,
    socketConnectionVersion,
  ]);

  // Desplazamiento automático al mensaje reciente.
  const lastMessageId =
    messages[messages.length - 1]?.id;

  useLayoutEffect(() => {
    const area = scrollArea.current;
    if (!area) return;

    area.scrollTop = area.scrollHeight;
  }, [matchId, lastMessageId]);

  const submit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!matchId || sending || !draft.trim()) {
      return;
    }

    setSending(true);

    try {
      await sendMessage(matchId, draft);

      setDraft('');
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar el mensaje.',
      );
    } finally {
      setSending(false);
    }
  };

  const doSafety = async () => {
    if (!person) return;

    try {
      if (action === 'block') {
        await blockUser(person.id);
        setOptions(false);
        navigate('/matches');
      } else {
        if (!reason) return;

        await reportUser(
          person.id,
          reason,
          details,
        );

        setOptions(false);
        setReason('');
        setDetails('');
      }
    } catch (err) {
      notify(
        'No se pudo completar la acción',
        err instanceof Error
          ? err.message
          : undefined,
        'warning',
      );
    }
  };

  return (
    <div className="chat-page">
      <div className="chat-page-title flex justify-between items-center mb-[25px]">
        <Link
          to="/matches"
          className="back-link text-[color:#797179]"
        >
          <Icon name="arrow-left" size={17} />
          Mis conexiones
        </Link>

        <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" />
          AQUÍ EMPIEZAN LAS HISTORIAS
        </span>
      </div>

      <div className="chat-frame grid grid-cols-[290px_minmax(0,1fr)] min-h-[520px] rounded-[23px] overflow-hidden bg-[color:#fffdfb] shadow-[var(--shadow)]">
        {/* LISTADO DE CONVERSACIONES */}
        <aside className="chat-list bg-[color:#fbf8f5] flex flex-col min-w-[0]">
          <div className="chat-list-title flex justify-between items-center p-[27px_23px]">
            <h2>Mensajes</h2>
            <span>{visibleMatches.length}</span>
          </div>

          <div className="chat-list-items p-[10px] overflow-auto flex-1">
            {visibleMatches.map(m => {
              const p = people.find(
                item => item.id === m.personId,
              );

              if (!p) return null;

              const last =
                getMessages(m.id).slice(-1)[0];

              const unread =
                unreadCount(m.id);

              return (
                <Link
                  to={`/chat/${m.id}`}
                  key={m.id}
                  className={`chat-list-item ${
                    m.id === matchId
                      ? 'chat-selected'
                      : ''
                  }`}
                >
                  <IdentityMark
                    person={p}
                    size="small"
                  />

                  <div>
                    <strong>{p.alias}</strong>
                    <p>
                      {last?.text ||
                        'Comienza algo nuevo'}
                    </p>
                  </div>

                  {unread > 0 && (
                    <span className="unread-bubble bg-[color:#ed8966] text-[color:#2d1c24] rounded-[100px] h-[23px] min-w-[23px] grid place-items-center text-[10px]">
                      {unread}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="chat-side-bottom p-[20px] text-[color:#b9a4af] text-[12px] flex items-center gap-[10px]">
            “ <span>Las palabras crean posibilidades.</span>
          </div>
        </aside>

        {person && match ? (
          <section className="conversation flex flex-col min-w-[0] min-h-[0]">
            {/* ENCABEZADO DEL CHAT */}
            <header className="conversation-header flex justify-between items-center p-[18px_25px] flex-none">
              <div className="conversation-who flex items-center gap-[12px]">
                <IdentityMark
                  person={person}
                  size="small"
                />

                <div>
                  <h2>{person.alias}</h2>
                  <span>
                    <i />
                    Conexión de Esencia
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="icon-button w-[39px] h-[39px] rounded-[12px] bg-[color:#fffdfb] grid place-items-center text-[color:#817780]"
                onClick={() => setOptions(true)}
                aria-label="Opciones de conversación"
              >
                <Icon name="shield" size={20} />
              </button>
            </header>

            {/* ÁREA DESPLAZABLE DE MENSAJES */}
            <div
              ref={scrollArea}
              className="message-scroll p-[20px_28px] flex-1 min-h-0 overflow-y-auto"
            >
              <div className="chat-date text-center text-[9px] tracking-[.16em] text-[color:#b7a0a6] font-[800] p-[12px]">
                UNA HISTORIA ENTRE DOS PERSONAS
              </div>

              <div className="chat-intro text-center max-w-[340px] m-[10px_auto_32px]">
                <span className="chat-intro-star text-[40px] text-[color:#cb947f]">
                  <Icon
                    name="message"
                    size={62}
                  />
                </span>

                <h3>
                  Tú y {person.alias} tienen algo en común.
                </h3>

                <p>
                  Una conversación sin fotografías. Solo preguntas,
                  palabras y ganas de descubrirse.
                </p>
              </div>

              <div className="messages-list flex flex-col gap-[15px]">
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={`message-item ${
                      message.from === 'me'
                        ? 'message-mine'
                        : 'message-theirs'
                    }`}
                  >
                    <div className="message-bubble bg-[color:#f0e8e5] p-[12px_16px] rounded-[15px_15px_15px_3px] text-[12px] text-[color:#433841] leading-[1.7] break-words">
                      {message.text}
                    </div>

                    {/* HORA Y ESTADO DEL MENSAJE */}
                    <span className="message-time inline-flex items-center gap-[4px] text-[color:#aaa0a5] text-[9px] mt-[5px]">
                      {timeOf(message.at)}

                      {message.from === 'me' && (
                        <span
                          className="inline-flex items-center gap-[4px]"
                          title={
                            message.read
                              ? 'El destinatario abrió la conversación'
                              : 'Mensaje guardado en el servidor'
                          }
                          aria-label={
                            message.read
                              ? 'Leído'
                              : 'Enviado'
                          }
                          style={{
                            color: message.read
                              ? '#44836d'
                              : undefined,
                          }}
                        >
                          <Icon
                            name="check"
                            size={13}
                          />

                          {message.read
                            ? 'Leído'
                            : 'Enviado'}
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CAJA PARA ESCRIBIR */}
            <div className="chat-composer p-[14px_22px_20px] bg-[color:#fffdfb]">
              <form onSubmit={submit}>
                <input
                  aria-label="Escribe tu mensaje"
                  value={draft}
                  maxLength={2000}
                  onChange={e =>
                    setDraft(e.target.value)
                  }
                  placeholder={`Escribe algo a ${person.alias}…`}
                />

                <button
                  type="submit"
                  className="send-button w-[42px] h-[42px] grid place-items-center bg-[color:#eb8869] text-[color:#301e28] rounded-[11px]"
                  disabled={!draft.trim() || sending}
                  aria-label="Enviar mensaje"
                >
                  <Icon
                    name="send"
                    size={19}
                  />
                </button>
              </form>

              {error && (
                <p className="field-error flex items-start gap-[8px] text-[12px] text-[color:#aa3d43] bg-[color:#fff0ef] p-[10px_13px] rounded-[10px] m-[5px_0]">
                  {error}
                </p>
              )}
            </div>
          </section>
        ) : (
          <section className="conversation conversation-empty flex flex-col min-w-[0] min-h-[0] items-center justify-center">
            <EmptyState
              icon="message"
              title="Elige una conversación"
              description="Abre un match para empezar a hablar. Si fue bloqueado, dejará de estar disponible."
              action={
                <Link
                  to="/matches"
                  className="button button-accent rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:var(--accent)] text-[color:#1f1516] shadow-[0_9px_23px_#ed775020]"
                >
                  Ver mis conexiones
                </Link>
              }
            />
          </section>
        )}
      </div>

      {/* OPCIONES DE SEGURIDAD DEL CHAT */}
      {options && person && (
        <Modal
          title={`Opciones para ${person.alias}`}
          onClose={() => setOptions(false)}
          footer={
            <>
              <button
                className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]"
                onClick={() =>
                  setOptions(false)
                }
              >
                Cancelar
              </button>

              <button
                className={`button ${
                  action === 'block'
                    ? 'button-danger'
                    : 'button-accent'
                }`}
                disabled={
                  action === 'report' && !reason
                }
                onClick={() =>
                  void doSafety()
                }
              >
                {action === 'block'
                  ? 'Bloquear'
                  : 'Registrar reporte'}
              </button>
            </>
          }
        >
          <div className="segmented safety-segments grid grid-cols-[1fr_1fr] bg-[color:#f2ece9] p-[4px] rounded-[12px] gap-[4px] mb-[20px]">
            <button
              className={
                action === 'report'
                  ? 'selected'
                  : ''
              }
              onClick={() =>
                setAction('report')
              }
            >
              <Icon name="flag" size={18} />
              Reportar
            </button>

            <button
              className={
                action === 'block'
                  ? 'selected'
                  : ''
              }
              onClick={() =>
                setAction('block')
              }
            >
              <Icon name="ban" size={18} />
              Bloquear
            </button>
          </div>

          {action === 'block' ? (
            <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">
              Al bloquear a {person.alias}, dejará de aparecer
              en tu lista de conexiones y no podrás conversar
              con esa persona.
            </p>
          ) : (
            <div className="form-stack flex flex-col gap-[9px]">
              <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">
                El reporte se enviará al servidor de Esencia.
              </p>

              <label
                className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                htmlFor="chat-reason"
              >
                Motivo
              </label>

              <select
                className="field-input"
                id="chat-reason"
                value={reason}
                onChange={e =>
                  setReason(e.target.value)
                }
              >
                <option value="">
                  Selecciona un motivo
                </option>

                {[
                  'Acoso',
                  'Contenido ofensivo',
                  'Suplantación',
                  'Otro',
                ].map(r => (
                  <option key={r}>
                    {r}
                  </option>
                ))}
              </select>

              <label
                className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                htmlFor="chat-details"
              >
                Detalles (opcional)
              </label>

              <textarea
                className="field-textarea resize-y min-h-[115px] leading-[1.6]"
                id="chat-details"
                maxLength={1000}
                value={details}
                onChange={e =>
                  setDetails(e.target.value)
                }
              />
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
