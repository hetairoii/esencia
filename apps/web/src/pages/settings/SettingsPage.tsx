
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon, Modal } from "../../components/ui";
import { useExperience } from "../../context/ExperienceContext";
import {
  connectionsApi,
  type ApiBlockedAccount,
} from "../../api/esenciaApi";

export function SettingsPage() {
  const {
    user,
    store,
    setPaused,
    setNotifications,
    logout,
    deleteAccount,
    unblockUser,
  } = useExperience();

  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Estado de la lista de bloqueos.
  const [blockedAccounts, setBlockedAccounts] =
    useState<ApiBlockedAccount[]>([]);

  const [loadingBlocks, setLoadingBlocks] = useState(true);
  const [blocksError, setBlocksError] = useState("");

  // Persona que el usuario desea desbloquear.
  const [unblockTarget, setUnblockTarget] =
    useState<ApiBlockedAccount | null>(null);

  /**
   * Consulta los bloqueos persistidos en PostgreSQL
   * mediante GET /api/v1/blocks.
   */
  const loadBlockedAccounts = useCallback(async () => {
    setLoadingBlocks(true);
    setBlocksError("");

    try {
      const remote = await connectionsApi.blockedAccounts();
      setBlockedAccounts(remote);
    } catch (err) {
      setBlocksError(
        err instanceof Error
          ? err.message
          : "No se pudieron consultar tus personas bloqueadas."
      );
    } finally {
      setLoadingBlocks(false);
    }
  }, []);

  // Recuperar la lista al abrir Ajustes.
  useEffect(() => {
    void Promise.resolve().then(() => loadBlockedAccounts());
  }, [loadBlockedAccounts, user?.id]);

  const handleLogout = async () => {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cerrar la sesión."
      );
    } finally {
      setBusy(false);
    }
  };

  /**
   * Elimina el bloqueo en PostgreSQL y lo retira
   * de la lista de Ajustes.
   */
  const handleUnblock = async () => {
    if (busy || !unblockTarget) return;

    setBusy(true);
    setError("");

    try {
      await unblockUser(unblockTarget.userId);

      setBlockedAccounts(current =>
        current.filter(
          account => account.userId !== unblockTarget.userId
        )
      );

      setUnblockTarget(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo desbloquear la cuenta."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (confirmText !== "ELIMINAR" || busy) return;

    setBusy(true);
    setError("");

    try {
      await deleteAccount();

      setConfirmOpen(false);
      setConfirmText("");

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar la cuenta."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  return (
    <div className="settings-page">
      <div className="page-heading flex justify-between items-center gap-[28px] mb-[44px]">
        <div>
          <span className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
            <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" />
            TU ESPACIO, TUS REGLAS
          </span>

          <h1>
            Todo a tu <em>manera.</em>
          </h1>

          <p>
            Configura tu experiencia. La tranquilidad también
            es parte de conectar.
          </p>
        </div>
      </div>

      {error && (
        <p
          className="field-error flex items-start gap-[8px] text-[12px] text-[color:#aa3d43] bg-[color:#fff0ef] p-[10px_13px] rounded-[10px] mb-[20px]"
          role="alert"
        >
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}

      <div className="settings-layout grid grid-cols-[minmax(0,1fr)_275px] gap-[22px] items-start">
        <section className="settings-main grid gap-[18px]">
          {/* CUENTA */}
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
                <span>
                  Biografía, respuestas, intereses y preferencias
                </span>
              </div>

              <Link
                to="/onboarding?edit=1&from=ajustes"
                className="text-link"
              >
                Editar
                <Icon name="arrow-up-right" size={18} />
              </Link>
            </div>
          </div>

          {/* DESCUBRIMIENTO */}
          <div className="setting-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
            <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
              <span className="setting-icon grid place-items-center bg-[color:#f7e6df] text-[color:#b97255] w-[44px] h-[44px] rounded-[13px]">
                <Icon name="sliders" size={21} />
              </span>

              <div>
                <h2>Descubrimiento</h2>
                <p>
                  Elige cómo quieres explorar nuevas historias.
                </p>
              </div>
            </div>

            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Pausar descubrimiento</strong>
                <span>
                  Oculta temporalmente las tarjetas en esta
                  sesión. No oculta tu perfil a otras personas.
                </span>
              </div>

              <label className="switch relative w-[48px] h-[27px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={store.discoveryPaused}
                  onChange={(event) =>
                    setPaused(event.target.checked)
                  }
                  aria-label="Pausar descubrimiento"
                />
                <span />
              </label>
            </div>

            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Preferencia de notificaciones</strong>
                <span>
                  Configuración visual provisional de esta sesión.
                </span>
              </div>

              <label className="switch relative w-[48px] h-[27px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={store.notificationsEnabled}
                  onChange={(event) =>
                    setNotifications(event.target.checked)
                  }
                  aria-label="Preferencia de notificaciones"
                />
                <span />
              </label>
            </div>
          </div>

          {/* PRIVACIDAD Y SEGURIDAD */}
          <div className="setting-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
            <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
              <span className="setting-icon grid place-items-center bg-[color:#f7e6df] text-[color:#b97255] w-[44px] h-[44px] rounded-[13px]">
                <Icon name="shield" size={21} />
              </span>

              <div>
                <h2>Privacidad y seguridad</h2>
                <p>
                  Diseñado para que tu esencia, y no tus fotos,
                  sea la protagonista.
                </p>
              </div>
            </div>

            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Sin almacenamiento de fotografías</strong>
                <span>
                  Esencia no permite subir imágenes de perfil
                  ni enviar fotos en chats.
                </span>
              </div>

              <Icon
                name="check-circle"
                size={21}
                className="setting-check"
              />
            </div>

            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Personas bloqueadas</strong>
                <span>
                  {loadingBlocks
                    ? "Consultando bloqueos..."
                    : `${blockedAccounts.length} persona(s) bloqueada(s)`}
                </span>
              </div>

              <Icon name="ban" size={19} />
            </div>

            {/* MENSAJE SI LA CONSULTA DE BLOQUEOS FALLA */}
            {blocksError && (
              <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
                <div>
                  <strong>No pudimos cargar tus bloqueos</strong>
                  <span>{blocksError}</span>
                </div>

                <button
                  type="button"
                  className="button button-outline rounded-[13px] px-[18px] py-[12px] bg-white"
                  onClick={() => void loadBlockedAccounts()}
                  disabled={loadingBlocks || busy}
                >
                  Reintentar
                </button>
              </div>
            )}

            {/* PERSONAS BLOQUEADAS DESDE POSTGRESQL */}

            {/* PERSONAS BLOQUEADAS DESDE POSTGRESQL */}
            {blockedAccounts.length > 0 && (
              <div className="rounded-2xl border border-[#eee5e1] bg-[#faf6f3] px-4 py-2 mb-3">
                {blockedAccounts.map((account, index) => (
                  <div
                    key={account.userId}
                    className={`flex items-center justify-between gap-4 py-3 ${index > 0 ? "border-t border-[#e9dfda]" : ""
                      }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {/* Avatar sin fotografía */}
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f1d5c8] text-lg font-semibold text-[#754838]">
                        {account.alias.charAt(0).toUpperCase()}
                      </div>

                      {/* Identidad del perfil bloqueado */}
                      <div className="flex min-w-0 flex-col gap-1">
                        <strong className="truncate text-[13px] font-bold text-[#30252e]">
                          {account.alias}
                        </strong>

                        <span className="text-[11px] text-[#8d8089]">
                          Bloqueo activo
                        </span>
                      </div>
                    </div>

                    {/* Acción para desbloquear */}
                    <button
                      type="button"
                      className="shrink-0 rounded-xl border border-[#e5d8d2] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#40343d] transition-colors hover:border-[#d8a18e] hover:bg-[#fff4ed] disabled:opacity-50"
                      disabled={busy}
                      aria-label={`Desbloquear a ${account.alias}`}
                      onClick={() => setUnblockTarget(account)}
                    >
                      Desbloquear
                    </button>
                  </div>
                ))}
              </div>
            )}


            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Reportes de seguridad</strong>
                <span>
                  {store.reports.length} reporte(s) enviado(s)
                  durante esta sesión.
                </span>
              </div>

              <Icon name="flag" size={19} />
            </div>
          </div>

          {/* CONTROL DE LA CUENTA */}
          <div className="setting-group setting-danger-group bg-[color:#fffdfb] rounded-[20px] p-[22px_29px]">
            <div className="setting-group-head flex items-center gap-[14px] pb-[22px]">
              <span className="setting-icon danger-icon grid place-items-center w-[44px] h-[44px] rounded-[13px] bg-[color:#ffebeb] text-[color:#b65356]">
                <Icon name="alert" size={21} />
              </span>

              <div>
                <h2>Control de la cuenta</h2>
                <p>
                  Controla tu información y tu sesión.
                </p>
              </div>
            </div>

            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Cerrar sesión</strong>
                <span>
                  Salir de Esencia sin eliminar tu perfil
                  del servidor.
                </span>
              </div>

              <button
                type="button"
                className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]"
                disabled={busy}
                onClick={() => {
                  void handleLogout();
                }}
              >
                <Icon name="logout" size={17} />
                {busy ? "Procesando..." : "Salir"}
              </button>
            </div>

            <div className="setting-line flex justify-between items-center gap-[18px] p-[17px_0]">
              <div>
                <strong>Eliminar mi cuenta</strong>
                <span>
                  Desactivar tu cuenta y eliminar tu perfil
                  del servidor de Esencia.
                </span>
              </div>

              <button
                type="button"
                className="button button-danger-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap text-[color:#a73a3d] border-[color:#f1cbcb] bg-[color:#fffafa]"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setConfirmOpen(true);
                }}
              >
                <Icon name="trash" size={17} />
                Eliminar
              </button>
            </div>
          </div>
        </section>

        {/* PANEL LATERAL */}
        <aside className="settings-side bg-[color:#302532] text-[color:#fff9f4] p-[27px] rounded-[20px]">
          <div className="settings-art text-[115px] leading-[1.1] text-[color:#edac9b]">
            <Icon name="message" size={62} />
          </div>

          <h2>Un lugar para conectar con calma.</h2>

          <p>
            Tu experiencia debe ser tan auténtica como
            las personas que conozcas.
          </p>

          <span>
            RESPETO · PRIVACIDAD · INTENCIÓN
          </span>

          {import.meta.env.DEV && (
            <Link
              to="/estado"
              className="settings-system-link flex gap-[9px] items-center mt-[25px] pt-[20px] text-[11px] text-[color:#e8bdad]"
            >
              <Icon name="globe" size={18} />
              Estado de los servicios
              <Icon name="arrow-up-right" size={16} />
            </Link>
          )}
        </aside>
      </div>

      {/* CONFIRMACIÓN DE DESBLOQUEO */}
      {unblockTarget && (
        <Modal
          title={`¿Desbloquear a ${unblockTarget.alias}?`}
          onClose={() => {
            if (!busy) setUnblockTarget(null);
          }}
          footer={
            <>
              <button
                type="button"
                className="button button-outline rounded-[13px] px-[18px] py-[12px] bg-white"
                disabled={busy}
                onClick={() => setUnblockTarget(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="button button-accent rounded-[13px] px-[18px] py-[12px]"
                disabled={busy}
                onClick={() => void handleUnblock()}
              >
                {busy
                  ? "Desbloqueando..."
                  : "Confirmar desbloqueo"}
              </button>
            </>
          }
        >
          <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">
            Vas a retirar el bloqueo de{" "}
            <strong>{unblockTarget.alias}</strong>.
            Podrían volver a encontrarse si sus preferencias
            son compatibles.
          </p>

          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </Modal>
      )}

      {/* CONFIRMACIÓN DE ELIMINACIÓN */}
      {confirmOpen && (
        <Modal
          title="¿Quieres eliminar tu cuenta?"
          onClose={() => {
            if (busy) return;
            setConfirmOpen(false);
            setConfirmText("");
          }}
          footer={
            <>
              <button
                type="button"
                className="button button-outline rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]"
                disabled={busy}
                onClick={() => {
                  setConfirmOpen(false);
                  setConfirmText("");
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="button button-danger rounded-[13px] inline-flex justify-center items-center gap-[12px] p-[12px_18px] font-[750] text-[13.5px] leading-[1.35] whitespace-nowrap bg-[color:#aa3437] text-[color:#fff]"
                disabled={
                  confirmText !== "ELIMINAR" || busy
                }
                onClick={() => {
                  void handleDelete();
                }}
              >
                {busy ? "Eliminando..." : "Eliminar cuenta"}
                <Icon name="trash" size={17} />
              </button>
            </>
          }
        >
          <p className="modal-intro text-[13px] text-[color:#827680] leading-[1.7] mb-[18px]">
            Esta acción desactivará tu cuenta, anonimizará
            tu correo y eliminará tu perfil del servidor.
            No podrás recuperar el acceso a esta cuenta.
            La operación no implica necesariamente eliminar
            todos los registros históricos de conversaciones.
          </p>

          <label
            className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
            htmlFor="confirm-deletion"
          >
            Escribe <strong>ELIMINAR</strong> para confirmar
          </label>

          <input
            id="confirm-deletion"
            className="field-input"
            value={confirmText}
            onChange={(event) =>
              setConfirmText(event.target.value)
            }
            placeholder="ELIMINAR"
            disabled={busy}
          />

          {error && (
            <p className="field-error mt-3" role="alert">
              {error}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
