import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, Modal } from '../../components/ui';
import { useExperience } from '../../context/ExperienceContext';
import { PEOPLE } from '../../data/sampleProfiles';

export function SettingsPage() {
  const { user, store, setPaused, setNotifications, logout, deleteAccount, unblockUser } = useExperience();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const navigate = useNavigate();
  if (!user) return null;
  return <div className="settings-page">
    <div className="page-heading flex justify-between items-center gap-[28px] mb-[44px]">
      <div>
        <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
          <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" /> TU ESPACIO, TUS REGLAS</span>
        <h1>Todo a tu <em>manera.</em>
        </h1>
        <p>Configura tu experiencia. La tranquilidad también es parte de conectar.</p>
      </div>
    </div>
    <div className="settings-layout grid grid-cols-[minmax(0,1fr)_275px] gap-[22px] items-start">
      <section className="settings-main grid gap-[18px]">
        <div className="setting-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
          <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
            <span className="setting-icon grid place-items-center bg-[color:#f7e6df] text-[color:#b97255] w-[44px] h-[44px] rounded-[13px]">
              <Icon name="user" size={21} />
            </span>
            <div>
              <h2>Tu cuenta</h2>
              <p>La información de tu espacio en Esencia.</p>
            </div>
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Correo electrónico</strong>
              <span>{user.email}</span>
            </div>
            <Icon name="lock" size={19} />
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Tu perfil</strong>
              <span>Biografía, respuestas, intereses y preferencias</span>
            </div>
            <Link to="/onboarding?edit=1" className="text-link">Editar <Icon name="arrow-up-right" size={18} />
            </Link>
          </div>
        </div>
        <div className="setting-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
          <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
            <span className="setting-icon grid place-items-center bg-[color:#f7e6df] text-[color:#b97255] w-[44px] h-[44px] rounded-[13px]">
              <Icon name="sliders" size={21} />
            </span>
            <div>
              <h2>Descubrimiento</h2>
              <p>Elige cómo quieres explorar nuevas historias.</p>
            </div>
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Pausar descubrimiento</strong>
              <span>Oculta las tarjetas mientras tomas un descanso.</span>
            </div>
            <label className="switch relative w-[48px] h-[27px] cursor-pointer">
              <input type="checkbox" checked={store.discoveryPaused} onChange={e => setPaused(e.target.checked)} aria-label="Pausar descubrimiento" />
              <span />
            </label>
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Recordatorios visuales</strong>
              <span>Mostrar indicadores de mensajes no leídos.</span>
            </div>
            <label className="switch relative w-[48px] h-[27px] cursor-pointer">
              <input type="checkbox" checked={store.notificationsEnabled} onChange={e => setNotifications(e.target.checked)} aria-label="Activar indicadores de mensajes" />
              <span />
            </label>
          </div>
        </div>
        <div className="setting-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
          <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
            <span className="setting-icon grid place-items-center bg-[color:#f7e6df] text-[color:#b97255] w-[44px] h-[44px] rounded-[13px]">
              <Icon name="shield" size={21} />
            </span>
            <div>
              <h2>Privacidad y seguridad</h2>
              <p>Diseñado para que tu esencia, y no tus fotos, sea la protagonista.</p>
            </div>
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Sin almacenamiento de fotografías</strong>
              <span>Esencia no permite subir imágenes de perfil ni enviar fotos en chats.</span>
            </div>
            <Icon name="check-circle" size={21} className="setting-check" />
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Personas bloqueadas</strong>
              <span>{store.blockedIds.length ? `${store.blockedIds.length} cuenta(s) bloqueada(s)` : 'No tienes personas bloqueadas'}</span>
            </div>
            <Icon name="ban" size={19} />
          </div>{store.blockedIds.map(id => {
            const person = PEOPLE.find(p => p.id === id); return <div className="setting-line blocked-account flex justify-between items-center gap-[18px] p-[17px_0]" key={id}>
              <div>
                <strong>{person?.alias ?? 'Perfil bloqueado'}</strong>
                <span>Esta persona no aparece en descubrimiento ni en tus conversaciones.</span>
              </div>
              <button type="button" className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]" onClick={() => unblockUser(id)}>Desbloquear</button>
            </div>;
          })}<div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Reportes de seguridad</strong>
              <span>{store.reports.length} reporte(s) registrados en este navegador.</span>
            </div>
            <Icon name="flag" size={19} />
          </div>
        </div>
        <div className="setting-group setting-danger-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
          <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
            <span className="setting-icon danger-icon grid place-items-center w-[44px] h-[44px] rounded-[13px] bg-[color:#ffebeb] text-[color:#b65356]">
              <Icon name="alert" size={21} />
            </span>
            <div>
              <h2>Control de la cuenta</h2>
              <p>Controla tu información y tu sesión.</p>
            </div>
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Cerrar sesión</strong>
              <span>Salir de tu espacio y conservar tu perfil en este dispositivo.</span>
            </div>
            <button className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]" onClick={() => { logout(); navigate('/'); }}>
              <Icon name="logout" size={17} /> Salir</button>
          </div>
          <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
            <div>
              <strong>Eliminar mi cuenta</strong>
              <span>Borrar el perfil, las conexiones y los mensajes de este navegador.</span>
            </div>
            <button className="button button-danger-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap text-[color:#a73a3d] border-[color:#f1cbcb] bg-[color:#fffafa]" onClick={() => setConfirmOpen(true)}>
              <Icon name="trash" size={17} /> Eliminar</button>
          </div>
        </div>
      </section>
      <aside className="settings-side bg-[color:#302532] text-[color:#fff9f4] p-[27px] rounded-[20px]">
        <div className="settings-art text-[115px] leading-[1.1] text-[color:#edac9b]">
          <Icon name="message" size={62} />
        </div>
        <h2>Un lugar para conectar con calma.</h2>
        <p>Tu experiencia debe ser tan auténtica como las personas que conozcas.</p>
        <span>RESPETO · PRIVACIDAD · INTENCIÓN</span>
        {import.meta.env.DEV && <Link to="/estado" className="settings-system-link flex gap-[9px] items-center mt-[25px] pt-[20px] text-[11px] text-[color:#e8bdad]">
          <Icon name="globe" size={18} /> Estado de los servicios <Icon name="arrow-up-right" size={16} />
        </Link>}
      </aside>
    </div>{confirmOpen && <Modal title="¿Quieres eliminar tu cuenta?" onClose={() => { setConfirmOpen(false); setConfirmText(''); }} footer={<>
      <button className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]" onClick={() => setConfirmOpen(false)}>Cancelar</button>
      <button className="button button-danger rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:#aa3437] text-[color:#fff]" disabled={confirmText !== 'ELIMINAR'} onClick={() => { deleteAccount(); setConfirmOpen(false); navigate('/'); }}>Eliminar cuenta <Icon name="trash" size={17} />
      </button>
    </>}>
      <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">Esta acción eliminará todos los datos guardados de esta cuenta en este navegador. El borrado del servidor se habilitará al completar la integración de la API; por ahora no elimina datos de un backend remoto.</p>
      <label className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]" htmlFor="confirm-deletion">Escribe <strong>ELIMINAR</strong> para confirmar</label>
      <input id="confirm-deletion" className="field-input" value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder="ELIMINAR" />
    </Modal>}</div>;
}
