import type { Person } from "../../types";

export function IdentityMark({ person, size = 'normal' }: { person: Pick<Person, 'alias' | 'id'>; size?: 'normal' | 'large' | 'small' }) {
  const shades = ['copper', 'violet', 'sage', 'rose', 'blue', 'gold'] as const;
  const index = Array.from(person.id).reduce((acc, char) => acc + char.charCodeAt(0), 0) % shades.length;
  return <span className={`identity-mark mark-${shades[index]} identity-${size}`} aria-label={`Identidad tipográfica de ${person.alias}`}>
    <span className="identity-spark absolute right-[-8px] top-[-22px] text-[100px] text-[color:#ffffff54] z-[0]" aria-hidden="true">“</span>
    <span className="identity-letter text-[color:#352537] z-[2] leading-[1]">{person.alias.slice(0, 1).toLocaleUpperCase()}</span>
    <span className="identity-ring w-[95%] h-[95%] rounded-full absolute left-[35%] top-[30%]" />
  </span>;
}
