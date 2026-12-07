import type { ReactNode } from "react";

export function Tag({ children, active = false, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  if (onClick) return <button type="button" onClick={onClick} className={`interest-tag ${active ? 'interest-active' : ''}`}>{children}</button>;
  return <span className="interest-tag inline-flex items-center gap-[5px] rounded-[30px] bg-[color:#fffcfa] text-[color:#6a6068] p-[9px_13px] text-[11px] font-[650]">{children}</span>;
}
