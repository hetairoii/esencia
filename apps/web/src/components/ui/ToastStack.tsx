import { useExperience } from "../../context/ExperienceContext";
import { Icon } from "./Icon";

export function ToastStack() {
  const { toasts, removeToast } = useExperience();
  return <div className="toast-stack fixed top-[24px] right-[24px] z-[150] flex flex-col gap-[9px]" aria-live="polite">{toasts.map(toast =>
    <div className={`toast toast-${toast.kind ?? 'success'}`} key={toast.id}>
      <span className="toast-icon text-[color:#a85b46] mt-[2px]">
        <Icon name={toast.kind === 'warning' ? 'alert' : 'check-circle'} size={21} />
      </span>
      <div>
        <strong>{toast.title}</strong>{toast.detail && <p>{toast.detail}</p>}</div>
      <button type="button" onClick={() => removeToast(toast.id)} aria-label="Cerrar notificación">
        <Icon name="x" size={16} />
      </button>
    </div>)}</div>;
}
