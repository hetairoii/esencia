import type { ReactNode } from "react";

export function Badge({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
  return <span className={`badge-chip ${accent ? 'badge-accent' : ''}`}>{children}</span>;
}
