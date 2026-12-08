import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export function EmptyState({ icon = 'quote', title, description, action }: { icon?: IconName; title: string; description: string; action?: ReactNode }) {
  return <section className="empty-state text-center rounded-[26px] bg-[color:#fffcfa] p-[70px_28px]">
    <div className="empty-symbol h-[72px] w-[72px] m-[0_auto_22px] grid place-items-center bg-[color:#f7e9e5] rounded-[22px] text-[color:#ba7662]">
      <Icon name={icon} size={33} />
    </div>
    <h2>{title}</h2>
    <p>{description}</p>{action}</section>;
}
