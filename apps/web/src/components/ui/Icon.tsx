import type { ReactNode, SVGProps } from "react";

export type IconName = 'arrow-right' | 'arrow-left' | 'arrow-up-right' | 'heart' | 'x' | 'message' | 'compass' | 'user' | 'settings' | 'shield' | 'chevron-left' | 'chevron-right' | 'quote' | 'check' | 'lock' | 'menu' | 'logout' | 'mail' | 'calendar' | 'sliders' | 'coffee' | 'send' | 'info' | 'refresh' | 'flag' | 'ban' | 'trash' | 'search' | 'eye' | 'eye-off' | 'clock' | 'edit' | 'plus' | 'users' | 'book' | 'moon' | 'check-circle' | 'alert' | 'bell' | 'bell-off' | 'pause' | 'play' | 'globe' | 'corner-down-right' | 'lightning';

export function Icon({ name, size = 20, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  const paths: Record<IconName, ReactNode> = {
    'arrow-right': <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>,
    'arrow-left': <>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </>,
    'arrow-up-right': <>
      <path d="M7 17 17 7M7 7h10v10" />
    </>,
    'heart': <path d="M20.8 4.6a5.4 5.4 0 0 0-7.7 0L12 5.8l-1.1-1.2a5.4 5.4 0 0 0-7.7 7.7L12 21l8.8-8.7a5.4 5.4 0 0 0 0-7.7Z" />,
    'x': <path d="M18 6 6 18M6 6l12 12" />,
    'message': <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4.5-1.2L3 20l1.3-4.4A8.4 8.4 0 0 1 3 11.5a9 9 0 1 1 18 0Z" />,
    'compass': <>
      <circle cx="12" cy="12" r="9" />
      <path d="m16 8-2.4 5.6L8 16l2.4-5.6L16 8Z" />
    </>,
    'user': <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </>,
    'users': <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.2a4 4 0 0 1 0 7.6M22 21v-2a4 4 0 0 0-3-3.9" />
      <circle cx="9" cy="7" r="4" />
    </>,
    'settings': <>
      <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
      <path d="M19.4 15a8.6 8.6 0 0 0 .1-6l2-1.6-2-3.4-2.4 1a8.5 8.5 0 0 0-5.2-3l-.4-2.5h-4L7 2a8.5 8.5 0 0 0-3.4 3L1.2 4 0 8l2 1.6a8.6 8.6 0 0 0 0 4.9L0 16l2 3.4 2.4-1A8.5 8.5 0 0 0 9 21l.4 2h4l.5-2a8.5 8.5 0 0 0 3.2-2.4l2.4 1 2-3.4-2.1-1.3Z" transform="translate(1 1) scale(.9)" />
    </>,
    'shield': <>
      <path d="m12 2 8 4v6c0 5.5-3.3 8.5-8 10-4.7-1.5-8-4.5-8-10V6l8-4Z" />
      <path d="m9 12 2 2 4-4" />
    </>,
    'chevron-left': <path d="m15 18-6-6 6-6" />,
    'chevron-right': <path d="m9 18 6-6-6-6" />,
    'quote': <>
      <path d="M10 11H5l2-5H5L2 12v6h8v-7ZM22 11h-5l2-5h-2l-3 6v6h8v-7Z" />
    </>,
    'check': <path d="m5 12 4 4L19 6" />,
    'check-circle': <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>,
    'lock': <>
      <rect x="4" y="10" width="16" height="12" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>,
    'menu': <path d="M4 7h16M4 12h16M4 17h16" />,
    'logout': <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </>,
    'mail': <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
      <path d="m3 6 9 7 9-7" />
    </>,
    'calendar': <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4M17 3v4M3 10h18" />
    </>,
    'sliders': <>
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2" />
      <circle cx="16" cy="17" r="2" />
    </>,
    'coffee': <>
      <path d="M4 9h13v6a6.5 6.5 0 0 1-13 0V9ZM17 10h2a3 3 0 0 1 0 6h-2M3 21h17M8 3v3M13 3v3" />
    </>,
    'send': <>
      <path d="m22 2-7.2 20-3.6-8.5L2 9.8 22 2Z" />
      <path d="M11.2 13.5 22 2" />
    </>,
    'info': <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>,
    'refresh': <>
      <path d="M20 7a8.5 8.5 0 0 0-14-2L4 7M4 3v4h4M4 17a8.5 8.5 0 0 0 14 2l2-2M20 21v-4h-4" />
    </>,
    'flag': <path d="M5 22V4m0 1c6-5 8 5 16 0v11c-8 5-10-5-16 0" />,
    'ban': <>
      <circle cx="12" cy="12" r="9" />
      <path d="M6 6 18 18" />
    </>,
    'trash': <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
    </>,
    'search': <>
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </>,
    'eye': <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
    'eye-off': <>
      <path d="M3 3 21 21M10 5.2A12 12 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-4 4.6M6 6.6A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 3-.5" />
    </>,
    'clock': <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l4 2" />
    </>,
    'edit': <>
      <path d="m4 20 4.5-1 11-11-3.5-3.5-11 11L4 20ZM14.8 5.7l3.5 3.5" />
    </>,
    'plus': <path d="M12 5v14M5 12h14" />,
    'book': <>
      <path d="M4 5a3 3 0 0 1 3-3h13v18H7a3 3 0 0 0-3 3V5ZM4 19a3 3 0 0 1 3-3h13" />
    </>,
    'moon': <path d="M21 14a9 9 0 0 1-11-11A9 9 0 1 0 21 14Z" />,
    'alert': <>
      <path d="M12 3 2 21h20L12 3Z" />
      <path d="M12 9v5M12 18h.01" />
    </>,
    'bell': <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
    </>,
    'bell-off': <>
      <path d="M3 3 21 21M18 8a6 6 0 0 0-10-4M6 8c0 7-3 7-3 9h14M10 21h4" />
    </>,
    'pause': <path d="M9 5v14M15 5v14" />,
    'play': <path d="m8 5 11 7-11 7V5Z" />,
    'globe': <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a17 17 0 0 1 0 18M12 3a17 17 0 0 0 0 18" />
    </>,
    'corner-down-right': <path d="M5 5v9a4 4 0 0 0 4 4h10m-5-5 5 5-5 5" />,
    'lightning': <path d="m13 2-9 11h7l-1 9 10-12h-7V2Z" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}


/** La marca de Esencia es exclusivamente tipográfica. */
