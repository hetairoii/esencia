import { useEffect, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Modal({ title, children, onClose, footer }: { title: string; children: ReactNode; onClose: () => void; footer?: ReactNode }) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, [onClose]);
  return <div className="modal-backdrop fixed z-[110] inset-[0] bg-[color:#1c1722b8] flex items-center justify-center p-[22px] overflow-y-auto" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card max-h-[90vh] flex flex-col bg-[color:#fffcf9] rounded-[23px] shadow-[0_30px_100px_#0006] overflow-hidden" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-header p-[26px_29px_19px] flex items-center justify-between">
        <h2>{title}</h2>
        <button type="button" className="icon-button w-[39px] h-[39px] rounded-[12px] bg-[color:#fffdfb] grid place-items-center text-[color:#817780]" onClick={onClose} aria-label="Cerrar">
          <Icon name="x" />
        </button>
      </div>
      <div className="modal-body p-[24px_29px] overflow-y-auto">{children}</div>
      {footer && <div className="modal-footer flex justify-end gap-[10px] p-[20px_29px] bg-[color:#f9f5f1]">{footer}</div>}
    </section>
  </div>;
}
