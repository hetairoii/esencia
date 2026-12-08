
/**
 * Adaptador del frontend de Esencia a la API real.
 * PostgreSQL es la fuente de verdad.
 * React mantiene el estado de la interfaz en memoria.
 *
 * El chat utiliza Socket.IO para tiempo real.
 * REST se utiliza para recuperar el historial,
 * sin consultas periódicas.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { canonicalCity, isSupportedCity } from '../utils/cities';

import {
  emptyPreferences,
  emptyProfile,
  freshStore,
} from '../data/sampleProfiles';

import type {
  ChatMessage,
  ExperienceStore,
  ExperienceUser,
  Match,
  Person,
  Preferences,
  ProfileForm,
  Reaction,
  Toast,
} from '../types';

import type {
  ApiInterest,
  ApiMatch,
  ApiMessage,
  ApiPrompt,
  DiscoveryCandidate,
  MeResponse,
} from '../api/contracts';

import {
  authApi,
  connectionsApi,
  profileApi,
} from '../api/esenciaApi';

import {
  refreshSession,
  setAccessToken,
} from '../api/client';

import {
  openChatSocket,
  sendSocketMessage,
} from '../realtime/chatSocket';

import type { Socket } from 'socket.io-client';

const shades: Person['shade'][] = [
  'copper',
  'violet',
  'sage',
  'rose',
  'blue',
  'gold',
];

function shadeFor(id: string): Person['shade'] {
  const hash = [...id].reduce(
    (value, letter) =>
      (value * 31 + letter.charCodeAt(0)) >>> 0,
    1,
  );

  return shades[hash % shades.length]!;
}

function toPerson(entry: DiscoveryCandidate): Person {
  const { profile } = entry;

  return {
    id: entry.userId,
    alias: profile.alias,
    age: profile.age,
    city: profile.city,
    gender: profile.gender,
    relationshipType: profile.relationshipType,
    bio: profile.bio,

    interests: profile.interests.map(i => i.name),

    answers: profile.answers.map(a => ({
      id: a.id,
      prompt: a.promptText,
      answer: a.answer,
    })),

    shade: shadeFor(entry.userId),

    tagline:
      profile.answers[0]?.answer ??
      'Una historia por descubrir',

    likesYou: false,
  };
}

function toMessage(
  message: ApiMessage,
  myUserId: string,
): ChatMessage {
  return {
    id: message.id,
    matchId: message.matchId,

    from:
      message.senderId === myUserId
        ? 'me'
        : message.senderId,

    text: message.body,
    at: message.createdAt,

    read:
      message.readAt !== null &&
      message.readAt !== undefined,
  };
}

function meToUser(me: MeResponse): ExperienceUser {
  const profile: ProfileForm = me.profile
    ? {
        alias: me.profile.alias,
        city: me.profile.city,
        gender: me.profile.gender,
        lookingForGender: me.profile.lookingForGender,
        relationshipType: me.profile.relationshipType,
        bio: me.profile.bio,

        interests: me.profile.interests.map(i => i.name),

        answers: me.profile.answers.map(a => ({
          promptId: a.promptId,
          answer: a.answer,
        })),
      }
    : emptyProfile();

  const preferences: Preferences = me.preference
    ? {
        minAge: me.preference.minAge,
        maxAge: me.preference.maxAge,
        city: me.preference.city,
        lookingForGender: me.preference.lookingForGender,
      }
    : emptyPreferences();

  return {
    id: me.id,
    email: me.email,
    birthDate: me.birthDate.slice(0, 10),
    profile,
    preferences,

    onboardingComplete: Boolean(
      me.profile &&
        me.preference &&
        me.profile.bio.trim().length >= 300 &&
        me.profile.answers.filter(a => a.answer.trim()).length >= 3,
    ),
  };
}

/**
 * Evita duplicados por UUID.
 * El mismo mensaje puede recibirse por message:new,
 * ACK del envío o carga REST del historial.
 */
function uniqueMessages(messages: ChatMessage[]): ChatMessage[] {
  const unique = new Map<string, ChatMessage>();

  messages.forEach(message => {
    unique.set(message.id, message);
  });

  return [...unique.values()].sort(
    (a, b) =>
      a.at.localeCompare(b.at) ||
      a.id.localeCompare(b.id),
  );
}

type ExperienceContextValue = {
  store: ExperienceStore;
  user: ExperienceUser | null;
  toasts: Toast[];

  people: Person[];
  discoverable: Person[];
  visibleMatches: Match[];

  initializing: boolean;
  catalogsLoading: boolean;
  socketConnectionVersion: number;

  prompts: ApiPrompt[];
  interests: ApiInterest[];

  register: (
    email: string,
    password: string,
    birthDate: string,
  ) => Promise<void>;

  login: (
    email: string,
    password: string,
  ) => Promise<boolean>;

  logout: () => Promise<void>;

  saveProfile: (
    profile: ProfileForm,
    preferences: Preferences,
  ) => Promise<void>;

  reactTo: (
    reaction: Reaction,
  ) => Promise<{
    isMatch: boolean;
    person: Person;
    matchId?: string;
  }>;

  sendMessage: (
    matchId: string,
    text: string,
  ) => Promise<void>;

  loadMessages: (matchId: string) => Promise<void>;
  markRead: (matchId: string) => Promise<void>;

  blockUser: (personId: string) => Promise<void>;
  unblockUser: (personId: string) => Promise<void>;

  reportUser: (
    personId: string,
    reason: string,
    details: string,
  ) => Promise<void>;

  setPaused: (paused: boolean) => void;
  setNotifications: (enabled: boolean) => void;

  resetDiscovery: () => Promise<void>;
  deleteAccount: () => Promise<void>;

  notify: (
    title: string,
    detail?: string,
    kind?: Toast['kind'],
  ) => void;

  removeToast: (id: number) => void;
  unreadCount: (matchId: string) => number;
  getMessages: (matchId: string) => ChatMessage[];

  refreshMatches: () => Promise<void>;
  refreshDiscovery: () => Promise<void>;
};

const Context = createContext<ExperienceContextValue | null>(null);

export function ExperienceProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [store, setStore] = useState<ExperienceStore>(freshStore);

  /**
   * CORRECCIÓN PRINCIPAL:
   *
   * Guardamos los mensajes recibidos por WebSocket
   * en un estado independiente.
   *
   * Las consultas REST que actualizan matches o perfiles
   * no pueden sobrescribir estos mensajes.
   */
  const [liveMessages, setLiveMessages] =
    useState<ChatMessage[]>([]);

  const [socketConnectionVersion, setSocketConnectionVersion] =
    useState(0);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [initializing, setInitializing] = useState(true);
  const [catalogsLoading, setCatalogsLoading] = useState(true);

  const [prompts, setPrompts] = useState<ApiPrompt[]>([]);
  const [interests, setInterests] = useState<ApiInterest[]>([]);

  const [feedPeople, setFeedPeople] = useState<Person[]>([]);
  const [matchPeople, setMatchPeople] = useState<Person[]>([]);

  const socketRef = useRef<Socket | null>(null);
  const userIdRef = useRef<string | null>(null);
  const notifiedMatches = useRef(new Set<string>());

  useEffect(() => {
    userIdRef.current = store.user?.id ?? null;
  }, [store.user?.id]);

  const removeToast = useCallback((id: number) => {
    setToasts(current => current.filter(t => t.id !== id));
  }, []);

  const notify = useCallback(
    (
      title: string,
      detail?: string,
      kind: Toast['kind'] = 'success',
    ) => {
      const id =
        Date.now() + Math.floor(Math.random() * 10000);

      setToasts(current => [
        ...current.slice(-2),
        { id, title, detail, kind },
      ]);

      window.setTimeout(() => removeToast(id), 4700);
    },
    [removeToast],
  );

  const applyMe = useCallback((me: MeResponse) => {
    const person = meToUser(me);

    setStore(current => ({
      ...current,
      user: person,
      account: person,
      credential: null,
    }));

    return person;
  }, []);

  /**
   * Incorpora mensajes recibidos por Socket.IO
   * o confirmados mediante ACK.
   *
   * Actualizar liveMessages provoca un render de React.
   * No utiliza polling HTTP.
   */
  const appendLiveMessage = useCallback(
    (message: ApiMessage, userId: string) => {
      setLiveMessages(current =>
        uniqueMessages([
          ...current,
          toMessage(message, userId),
        ]),
      );
    },
    [],
  );

  const refreshDiscovery = useCallback(async () => {
    const response = await connectionsApi.feed();
    setFeedPeople(response.map(toPerson));
  }, []);

  const refreshMatches = useCallback(async () => {
    const remote = await connectionsApi.matches();

    setMatchPeople(previous =>
      remote
        .map(
          item =>
            previous.find(p => p.id === item.userId) ?? {
              id: item.userId,
              alias: item.alias,
              age: 0,
              city: '',
              gender: '',
              relationshipType: '',
              bio: '',
              interests: [],
              answers: [],
              shade: shadeFor(item.userId),
              tagline: 'Una historia por descubrir',
              likesYou: false,
            },
        )
        .map((p, index) => ({
          ...p,
          alias: remote[index]!.alias,
        })),
    );

    setStore(current => {
      const matches: Match[] = remote.map(
        (entry: ApiMatch) => ({
          id: entry.matchId,
          personId: entry.userId,
          createdAt: entry.createdAt,
          prompt: entry.alias,
          unreadCount: entry.unreadCount,
        }),
      );

      const lastMessages = remote
        .filter(entry => entry.lastMessage)
        .map(entry =>
          toMessage(
            entry.lastMessage!,
            current.user?.id ?? '',
          ),
        );

      return {
        ...current,
        matches,

        messages: uniqueMessages([
          ...current.messages.filter(m =>
            matches.some(match => match.id === m.matchId),
          ),
          ...lastMessages,
        ]),
      };
    });
  }, []);

  // Restaurar sesión desde la cookie httpOnly.
  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const session = await refreshSession();

        if (!session || !mounted) return;

        const me = await profileApi.me();

        if (mounted) {
          applyMe(me);
        }
      } catch {
        setAccessToken(null);
      } finally {
        if (mounted) {
          setInitializing(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [applyMe]);

  // Cargar catálogos desde PostgreSQL.
  useEffect(() => {
    let mounted = true;

    void Promise.all([
      profileApi.prompts(),
      profileApi.interests(),
    ])
      .then(([remotePrompts, remoteInterests]) => {
        if (!mounted) return;
        setPrompts(remotePrompts);
        setInterests(remoteInterests);
      })
      .catch(() => {
        if (mounted) {
          notify(
            'No se pudo cargar el catálogo',
            'Comprueba la API y el seed de Prisma.',
            'warning',
          );
        }
      })
      .finally(() => {
        if (mounted) {
          setCatalogsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [notify]);

  // Recuperar conexiones al iniciar sesión.
  useEffect(() => {
    if (!store.user?.id) return;

    let mounted = true;

    void Promise.resolve()
      .then(() => refreshMatches())
      .catch(error => {
        if (mounted) {
          notify(
            'No se pudieron cargar los matches',
            error instanceof Error ? error.message : undefined,
            'warning',
          );
        }
      });

    if (store.user.onboardingComplete) {
      void Promise.resolve()
        .then(() => refreshDiscovery())
        .catch(error => {
        if (mounted) {
          notify(
            'No se pudieron cargar perfiles',
            error instanceof Error ? error.message : undefined,
            'warning',
          );
        }
      });
    }

    return () => {
      mounted = false;
    };
  }, [
    store.user?.id,
    store.user?.onboardingComplete,
    refreshMatches,
    refreshDiscovery,
    notify,
  ]);

  /**
   * Socket.IO: conexión principal del chat.
   *
   * Todos los eventos entrantes actualizan React
   * directamente, sin consultas HTTP periódicas.
   */
  useEffect(() => {
    if (!store.user?.id) return;

    const socket = openChatSocket({
      onMatch: event => {
        void refreshMatches().catch(() => {});
        void refreshDiscovery().catch(() => {});

        if (!notifiedMatches.current.has(event.matchId)) {
          notifiedMatches.current.add(event.matchId);

          notify(
            '¡Nueva conexión en Esencia!',
            'El interés es mutuo. Tu nueva conversación te espera.',
          );
        }
      },

      onMessage: event => {
        const myId = userIdRef.current;

        if (!myId) return;

        // Actualización directa desde WebSocket.
        appendLiveMessage(event, myId);

        // Diagnóstico temporal, solo en desarrollo.
        // No muestra tokens ni contenido de mensajes.
        if (import.meta.env.DEV) {
          console.info(
            '[Esencia chat] message:new recibido:',
            event.id,
          );
        }

        // Actualizar lista de conexiones y contadores.
        void refreshMatches().catch(() => {});

        if (
          window.location.pathname === `/chat/${event.matchId}` &&
          event.senderId !== myId
        ) {
          void connectionsApi
            .readMessages(event.matchId)
            .then(() => refreshMatches())
            .catch(() => {});
        }
      },

      onRead: event => {
        setStore(current => ({
          ...current,
          messages: current.messages.map(m =>
            m.matchId === event.matchId && m.from === 'me'
              ? { ...m, read: true }
              : m,
          ),
        }));

        setLiveMessages(current =>
          current.map(m =>
            m.matchId === event.matchId && m.from === 'me'
              ? { ...m, read: true }
              : m,
          ),
        );
      },

      onConnected: () => {
        // La página de chat recuperará el historial
        // cuando ocurra una reconexión.
        setSocketConnectionVersion(version => version + 1);

        void refreshMatches().catch(() => {});
      },

      onError: message => {
        console.warn('Socket.IO /chat:', message);
      },
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [
    store.user?.id,
    refreshMatches,
    refreshDiscovery,
    notify,
    appendLiveMessage,
  ]);

  const register = useCallback(
    async (
      email: string,
      password: string,
      birthDate: string,
    ) => {
      await authApi.register(email, password, birthDate);

      const me = await profileApi.me();
      applyMe(me);

      setFeedPeople([]);
      setMatchPeople([]);
      setLiveMessages([]);

      notifiedMatches.current.clear();

      notify(
        'Tu historia comienza aquí',
        'Completa tu perfil para descubrir nuevas conexiones.',
      );
    },
    [applyMe, notify],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      await authApi.login(email, password);

      const me = await profileApi.me();
      const person = applyMe(me);

      setFeedPeople([]);
      setMatchPeople([]);
      setLiveMessages([]);

      notifiedMatches.current.clear();

      notify(
        'Qué gusto verte de nuevo',
        'Tu historia continúa.',
      );

      return person.onboardingComplete;
    },
    [applyMe, notify],
  );

  const logout = useCallback(async () => {
    await authApi.logout();

    socketRef.current?.disconnect();

    setStore(freshStore());
    setFeedPeople([]);
    setMatchPeople([]);
    setLiveMessages([]);

    notifiedMatches.current.clear();

    notify('Sesión cerrada');
  }, [notify]);

  const saveProfile = useCallback(
    async (
      profile: ProfileForm,
      preferences: Preferences,
    ) => {
      if (
        profile.alias.trim().length < 2 ||
        !isSupportedCity(profile.city)
      ) {
        throw new Error(
          'Completa tu alias y selecciona una ciudad.',
        );
      }

      if (
        profile.bio.trim().length < 300 ||
        profile.answers.filter(a => a.answer.trim()).length < 3
      ) {
        throw new Error(
          'Completa la biografía y al menos tres respuestas.',
        );
      }

      if (
        profile.interests.length > 10 ||
        profile.answers.length > 5
      ) {
        throw new Error(
          'Has superado el máximo de intereses o respuestas.',
        );
      }

      if (
        !isSupportedCity(preferences.city) ||
        preferences.minAge < 18 ||
        preferences.maxAge > 120 ||
        preferences.maxAge < preferences.minAge
      ) {
        throw new Error('Revisa tus preferencias.');
      }

      if (!prompts.length || !interests.length) {
        throw new Error(
          'El catálogo de preguntas e intereses no está disponible.',
        );
      }

      const interestIds = profile.interests.map(
        name => interests.find(item => item.name === name)?.id,
      );

      if (interestIds.some(id => !id)) {
        throw new Error(
          'Uno de tus intereses no existe en el catálogo del servidor.',
        );
      }

      const promptIds = new Set(
        prompts.map(prompt => prompt.id),
      );

      if (
        profile.answers.some(
          answer => !promptIds.has(answer.promptId),
        )
      ) {
        throw new Error(
          'Una pregunta seleccionada no existe en el servidor.',
        );
      }

      await profileApi.saveProfile({
        alias: profile.alias.trim(),
        city: canonicalCity(profile.city),
        gender: profile.gender,
        lookingForGender: profile.lookingForGender,
        relationshipType: profile.relationshipType,
        bio: profile.bio.trim(),
        interestIds: interestIds as string[],
      });

      await profileApi.savePreferences({
        ...preferences,
        city: canonicalCity(preferences.city),
      });

      await profileApi.saveAnswers(
        profile.answers.map(a => ({
          promptId: a.promptId,
          answer: a.answer.trim(),
        })),
      );

      applyMe(await profileApi.me());
      await refreshDiscovery();

      notify(
        'Tu esencia está lista',
        'Ya puedes descubrir conexiones reales.',
      );
    },
    [
      interests,
      prompts,
      applyMe,
      refreshDiscovery,
      notify,
    ],
  );

  const reactTo = useCallback(
    async (reaction: Reaction) => {
      const person = feedPeople.find(
        item => item.id === reaction.personId,
      );

      if (!person) {
        throw new Error(
          'No se encontró el perfil en el feed.',
        );
      }

      const result = await connectionsApi.react({
        toUserId: reaction.personId,
        type: reaction.type,

        ...(reaction.answerId
          ? { answerId: reaction.answerId }
          : {}),

        ...(reaction.comment
          ? { comment: reaction.comment }
          : {}),
      });

      setStore(current => ({
        ...current,
        reactions: [
          ...current.reactions,
          reaction,
        ],
      }));

      setFeedPeople(current =>
        current.filter(p => p.id !== reaction.personId),
      );

      if (result.match) {
        notifiedMatches.current.add(result.matchId);

        await refreshMatches();

        return {
          isMatch: true,
          person,
          matchId: result.matchId,
        };
      }

      return {
        isMatch: false,
        person,
      };
    },
    [feedPeople, refreshMatches],
  );

  /**
   * Recuperar historial REST.
   * Las respuestas antiguas se combinan con el estado,
   * nunca reemplazan los mensajes en vivo.
   */
  const loadMessages = useCallback(async (matchId: string) => {
    const me = userIdRef.current;

    if (!me) return;

    let cursor: string | undefined;
    const received: ChatMessage[] = [];

    for (let page = 0; page < 5; page++) {
      const result = await connectionsApi.messages(matchId, cursor);

      received.push(
        ...result.messages.map(m => toMessage(m, me)),
      );

      if (!result.nextCursor) break;

      cursor = result.nextCursor;
    }

    setStore(current => {
      if (current.user?.id !== me) return current;

      return {
        ...current,
        messages: uniqueMessages([
          ...current.messages,
          ...received,
        ]),
      };
    });
  }, []);

  /**
   * Enviar por Socket.IO.
   * La confirmación ACK incluye el mensaje
   * persistido en PostgreSQL.
   */
  const sendMessage = useCallback(
    async (matchId: string, text: string) => {
      const body = text.trim();

      if (!body || body.length > 2000) {
        throw new Error(
          'El mensaje debe tener entre 1 y 2000 caracteres.',
        );
      }

      const me = userIdRef.current;

      if (!me) {
        throw new Error(
          'Necesitas iniciar sesión para enviar mensajes.',
        );
      }

      const response = await sendSocketMessage(
        socketRef.current,
        matchId,
        body,
      );

      // Mostrar mensaje propio inmediatamente después
      // de la confirmación del servidor.
      appendLiveMessage(response, me);

      void refreshMatches().catch(() => {});
    },
    [refreshMatches, appendLiveMessage],
  );

  const markRead = useCallback(async (matchId: string) => {
    await connectionsApi.readMessages(matchId);

    setStore(current => ({
      ...current,
      matches: current.matches.map(m =>
        m.id === matchId
          ? { ...m, unreadCount: 0 }
          : m,
      ),
      messages: current.messages.map(m =>
        m.matchId === matchId && m.from !== 'me'
          ? { ...m, read: true }
          : m,
      ),
    }));

    setLiveMessages(current =>
      current.map(m =>
        m.matchId === matchId && m.from !== 'me'
          ? { ...m, read: true }
          : m,
      ),
    );
  }, []);

  const blockUser = useCallback(
    async (personId: string) => {
      await connectionsApi.block(personId);

      setStore(current => ({
        ...current,
        blockedIds: [
          ...new Set([
            ...current.blockedIds,
            personId,
          ]),
        ],
        matches: current.matches.filter(
          m => m.personId !== personId,
        ),
      }));

      setFeedPeople(current =>
        current.filter(p => p.id !== personId),
      );

      notify(
        'Perfil bloqueado',
        'No volverá a aparecer en tus conexiones.',
      );
    },
    [notify],
  );

  const unblockUser = useCallback(
    async (personId: string) => {
      await connectionsApi.unblock(personId);

      setStore(current => ({
        ...current,
        blockedIds: current.blockedIds.filter(
          id => id !== personId,
        ),
      }));

      notify('Bloqueo retirado');
    },
    [notify],
  );

  const reportUser = useCallback(
    async (
      personId: string,
      reason: string,
      details: string,
    ) => {
      if (!reason.trim()) {
        throw new Error('Selecciona un motivo.');
      }

      await connectionsApi.report(
        personId,
        reason,
        details,
      );

      setStore(current => ({
        ...current,
        reports: [
          ...current.reports,
          {
            personId,
            reason,
            details,
            createdAt: new Date().toISOString(),
          },
        ],
      }));

      notify(
        'Reporte enviado',
        'El equipo de Esencia lo ha recibido.',
      );
    },
    [notify],
  );

  const setPaused = useCallback(
    (paused: boolean) => {
      setStore(current => ({
        ...current,
        discoveryPaused: paused,
      }));

      notify(
        paused
          ? 'Descubrimiento pausado en esta sesión'
          : 'Descubrimiento activado',
      );
    },
    [notify],
  );

  const setNotifications = useCallback(
    (enabled: boolean) => {
      setStore(current => ({
        ...current,
        notificationsEnabled: enabled,
      }));
    },
    [],
  );

  const resetDiscovery = useCallback(async () => {
    await refreshDiscovery();

    notify(
      'Perfiles actualizados',
      'Las reacciones previas siguen guardadas en el servidor.',
    );
  }, [refreshDiscovery, notify]);

  const deleteAccount = useCallback(async () => {
    await profileApi.delete();

    setAccessToken(null);
    socketRef.current?.disconnect();

    setStore(freshStore());
    setFeedPeople([]);
    setMatchPeople([]);
    setLiveMessages([]);

    notify(
      'Cuenta eliminada',
      'Tu cuenta ha sido desactivada en el servidor.',
    );
  }, [notify]);

  const unreadCount = useCallback(
    (matchId: string) =>
      store.matches.find(
        m => m.id === matchId,
      )?.unreadCount ?? 0,
    [store.matches],
  );

  /**
   * Combinar historial REST y mensajes en vivo.
   * Esta función se vuelve a crear cuando cambia
   * liveMessages, haciendo que React actualice el chat.
   */
  const getMessages = useCallback(
    (matchId: string) =>
      uniqueMessages([
        ...store.messages.filter(
          m => m.matchId === matchId,
        ),
        ...liveMessages.filter(
          m => m.matchId === matchId,
        ),
      ]),
    [store.messages, liveMessages],
  );

  const visibleMatches = useMemo(
    () =>
      store.matches.filter(
        m => !store.blockedIds.includes(m.personId),
      ),
    [store.matches, store.blockedIds],
  );

  const people = useMemo(() => {
    const map = new Map<string, Person>();

    matchPeople.forEach(p => map.set(p.id, p));
    feedPeople.forEach(p => map.set(p.id, p));

    return [...map.values()];
  }, [feedPeople, matchPeople]);

  const discoverable = useMemo(
    () =>
      feedPeople.filter(
        p =>
          !store.blockedIds.includes(p.id) &&
          !store.reactions.some(r => r.personId === p.id) &&
          !store.matches.some(m => m.personId === p.id),
      ),
    [
      feedPeople,
      store.blockedIds,
      store.reactions,
      store.matches,
    ],
  );

  const value: ExperienceContextValue = {
    store,
    user: store.user,
    toasts,
    people,
    discoverable,
    visibleMatches,
    initializing,
    catalogsLoading,
    socketConnectionVersion,
    prompts,
    interests,

    register,
    login,
    logout,
    saveProfile,
    reactTo,

    sendMessage,
    loadMessages,
    markRead,

    blockUser,
    unblockUser,
    reportUser,

    setPaused,
    setNotifications,
    resetDiscovery,
    deleteAccount,

    notify,
    removeToast,
    unreadCount,
    getMessages,

    refreshMatches,
    refreshDiscovery,
  };

  return (
    <Context.Provider value={value}>
      {children}
    </Context.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useExperience(): ExperienceContextValue {
  const context = useContext(Context);

  if (!context) {
    throw new Error(
      'useExperience debe usarse dentro de ExperienceProvider',
    );
  }

  return context;
}
