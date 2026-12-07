/**
 * Estado LOCAL para revisar el diseño y los flujos del prototipo.
 * NO implementa autenticación de producción. Sustituir al integrar la API real:
 * access token JWT en memoria y refresh token en cookie httpOnly.
 * Los datos guardados en localStorage son provisionales y no son del servidor.
 */
import { canonicalCity, isSupportedCity } from '../utils/cities';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { emptyPreferences, emptyProfile, freshStore, PEOPLE } from '../data/sampleProfiles';
import type { ChatMessage, ExperienceStore, ExperienceUser, Match, Person, Preferences, ProfileForm, Reaction, Toast } from '../types';

const STORAGE_KEY = 'esencia_frontend_local_v3';

function loadStore(): ExperienceStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshStore();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !('matches' in parsed) || !Array.isArray(parsed.matches)) return freshStore();
    return { ...freshStore(), ...(parsed as Partial<ExperienceStore>) };
  } catch { return freshStore(); }
}

function ageFromDate(value: string): number {
  const b = new Date(`${value}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) age--;
  return age;
}


// Credenciales exclusivas del prototipo local. No son autenticación de producción:
// al integrar /auth, este adaptador será reemplazado por JWT + cookie httpOnly.
// No persistimos contraseñas en texto plano. El hash local NO sustituye argon2 del servidor.
const encoder = new TextEncoder();
function toBase64(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}
function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), letter => letter.charCodeAt(0));
}
async function deriveVerifier(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: saltBuffer, iterations: 150_000, hash: 'SHA-256' }, key, 256);
  return toBase64(new Uint8Array(bits));
}
function validBirthDate(input: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) return false;
  const value = new Date(`${input}T00:00:00.000Z`);
  return !Number.isNaN(value.valueOf()) && value.toISOString().slice(0, 10) === input &&
    value.getUTCFullYear() >= 1900 && value.valueOf() <= Date.now();
}
function canSeeEachOther(person: Person, me: ExperienceUser): boolean {
  const myAge = ageFromDate(me.birthDate);
  const myChoice = me.preferences.lookingForGender.toLowerCase();
  const theirChoice = (person.lookingForGender ?? 'todos').toLowerCase();
  const theirMin = person.preferredMinAge ?? 18;
  const theirMax = person.preferredMaxAge ?? 120;
  return me.profile.bio.trim().length >= 300 && me.profile.answers.filter(a => a.answer.trim()).length >= 3 &&
    me.onboardingComplete && person.age >= me.preferences.minAge && person.age <= me.preferences.maxAge &&
    person.city.toLowerCase() === me.preferences.city.trim().toLowerCase() &&
    (myChoice === 'todos' || myChoice === person.gender.toLowerCase()) &&
    (theirChoice === 'todos' || theirChoice === me.profile.gender.toLowerCase()) &&
    myAge >= theirMin && myAge <= theirMax &&
    (!person.preferredCity || person.preferredCity.toLowerCase() === me.profile.city.trim().toLowerCase());
}

type ExperienceContextValue = {
  store: ExperienceStore;
  user: ExperienceUser | null;
  toasts: Toast[];
  people: Person[];
  discoverable: Person[];
  visibleMatches: Match[];
  register: (email: string, password: string, birthDate: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  saveProfile: (profile: ProfileForm, preferences: Preferences) => void;
  reactTo: (reaction: Reaction) => { isMatch: boolean; person: Person };
  sendMessage: (matchId: string, text: string) => void;
  markRead: (matchId: string) => void;
  blockUser: (personId: string) => void;
  unblockUser: (personId: string) => void;
  reportUser: (personId: string, reason: string, details: string) => void;
  setPaused: (paused: boolean) => void;
  setNotifications: (enabled: boolean) => void;
  resetDiscovery: () => void;
  deleteAccount: () => void;
  notify: (title: string, detail?: string, kind?: Toast['kind']) => void;
  removeToast: (id: number) => void;
  unreadCount: (matchId: string) => number;
  getMessages: (matchId: string) => ChatMessage[];
};

const Context = createContext<ExperienceContextValue | null>(null);

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<ExperienceStore>(loadStore);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch { /* almacenamiento deshabilitado */ }
  }, [store]);

  const removeToast = useCallback((id: number) => setToasts(current => current.filter(t => t.id !== id)), []);
  const notify = useCallback((title: string, detail?: string, kind: Toast['kind'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setToasts(current => [...current.slice(-2), { id, title, detail, kind }]);
    window.setTimeout(() => removeToast(id), 4700);
  }, [removeToast]);

  const register = useCallback(async (email: string, password: string, birthDate: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) throw new Error('Introduce un correo electrónico válido.');
    if (password.length < 8 || password.length > 72 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      throw new Error('La contraseña debe tener entre 8 y 72 caracteres, una letra y un número.');
    }
    if (!validBirthDate(birthDate)) throw new Error('Introduce una fecha de nacimiento válida.');
    if (ageFromDate(birthDate) < 18) throw new Error('Debes tener al menos 18 años para usar Esencia.');
    if (store.account) throw new Error('Ya existe una cuenta en este navegador. Inicia sesión con ella o elimina primero los datos locales desde Ajustes.');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const verifier = await deriveVerifier(password, salt);
    const person: ExperienceUser = {
      id: crypto.randomUUID(), email: normalizedEmail, birthDate, profile: emptyProfile(),
      preferences: emptyPreferences(), onboardingComplete: false,
    };
    setStore({
      ...freshStore(), user: person, account: person,
      credential: { email: normalizedEmail, salt: toBase64(salt), verifier }
    });
    notify('Tu historia comienza aquí', 'Completa tu perfil para poder descubrir nuevas conexiones.');
  }, [notify, store.account]);

  const login = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail) || !password) throw new Error('Introduce tu correo y contraseña.');
    if (!store.account || !store.credential || store.credential.email !== normalizedEmail) {
      throw new Error('Correo o contraseña incorrectos.');
    }
    const actual = await deriveVerifier(password, fromBase64(store.credential.salt));
    if (actual !== store.credential.verifier) throw new Error('Correo o contraseña incorrectos.');
    setStore(current => ({ ...current, user: current.account }));
    notify('Qué bueno tenerte aquí', 'Tu historia continúa.');
  }, [notify, store.account, store.credential]);

  const logout = useCallback(() => {
    setStore(current => ({ ...current, user: null }));
    notify('Sesión cerrada');
  }, [notify]);

  const saveProfile = useCallback((profile: ProfileForm, preferences: Preferences) => {
    if (profile.alias.trim().length < 2 || !isSupportedCity(profile.city)) throw new Error('Completa tu alias y ciudad.');
    if (profile.bio.trim().length < 300) throw new Error('Tu biografía debe tener al menos 300 caracteres.');
    if (profile.answers.filter(a => a.answer.trim()).length < 3) throw new Error('Responde al menos tres preguntas.');
    if (profile.answers.length > 5) throw new Error('Puedes responder un máximo de cinco preguntas.');
    if (profile.interests.length > 10) throw new Error('Puedes seleccionar como máximo diez intereses.');
    if (preferences.minAge < 18 || preferences.maxAge < preferences.minAge || preferences.maxAge > 120 || !isSupportedCity(preferences.city) || !preferences.lookingForGender) throw new Error('Revisa el rango de edades, la ciudad y el género buscado.');
    setStore(current => {
      if (!current.user) return current;
      const updated = { ...current.user, profile: { ...profile, city: canonicalCity(profile.city), lookingForGender: preferences.lookingForGender, alias: profile.alias.trim(), bio: profile.bio.trim() }, preferences: { ...preferences, city: canonicalCity(preferences.city) }, onboardingComplete: true };
      return { ...current, user: updated, account: updated };
    });
    notify('Tu esencia está lista', 'Ya puedes empezar a descubrir conexiones.');
  }, [notify]);

  const reactTo = useCallback((reaction: Reaction) => {
    const person = PEOPLE.find(p => p.id === reaction.personId);
    if (!person) throw new Error('No se encontró el perfil.');
    if (store.reactions.some(r => r.personId === reaction.personId)) throw new Error('Ya interactuaste con este perfil.');
    if (store.blockedIds.includes(reaction.personId)) throw new Error('Este perfil está bloqueado.');
    const isMatch = reaction.type === 'LIKE' && person.likesYou;
    setStore(current => ({
      ...current,
      reactions: [...current.reactions, reaction],
      matches: isMatch ? [...current.matches, {
        id: `match-${reaction.personId}`, personId: reaction.personId,
        createdAt: new Date().toISOString(), prompt: person.tagline,
      }] : current.matches,
    }));
    if (isMatch) notify('¡Hay conexión!', `A ${person.alias} también le interesa conocerte.`, 'success');
    else if (reaction.type === 'LIKE') notify('Se envió tu like', 'Las mejores historias empiezan con curiosidad.');
    else notify('Seguimos explorando', 'Hay muchas otras historias por descubrir.', 'info');
    return { isMatch, person };
  }, [notify, store.blockedIds, store.reactions]);

  const sendMessage = useCallback((matchId: string, text: string) => {
    const body = text.trim();
    if (!body || body.length > 2000) throw new Error('Escribe un mensaje de hasta 2000 caracteres.');
    if (!store.matches.some(m => m.id === matchId && !store.blockedIds.includes(m.personId))) throw new Error('Esta conversación no está disponible.');
    setStore(current => ({
      ...current, messages: [...current.messages, {
        id: `local-${Date.now()}-${Math.random().toString(16).slice(2)}`, matchId,
        from: 'me', text: body, at: new Date().toISOString(), read: false,
      }]
    }));
  }, [store.blockedIds, store.matches]);

  const markRead = useCallback((matchId: string) => {
    setStore(current => {
      if (!current.messages.some(m => m.matchId === matchId && m.from !== 'me' && !m.read)) return current;
      return { ...current, messages: current.messages.map(m => m.matchId === matchId && m.from !== 'me' ? { ...m, read: true } : m) };
    });
  }, []);

  const blockUser = useCallback((personId: string) => {
    setStore(current => ({ ...current, blockedIds: current.blockedIds.includes(personId) ? current.blockedIds : [...current.blockedIds, personId] }));
    notify('Perfil bloqueado', 'Este perfil dejará de aparecer en tus conexiones.');
  }, [notify]);
  const unblockUser = useCallback((personId: string) => {
    setStore(current => ({ ...current, blockedIds: current.blockedIds.filter(id => id !== personId) }));
    notify('Bloqueo retirado', 'Puedes volver a encontrar este perfil si cumple tus preferencias.');
  }, [notify]);
  const reportUser = useCallback((personId: string, reason: string, details: string) => {
    if (!reason.trim()) throw new Error('Selecciona un motivo.');
    setStore(current => ({ ...current, reports: [...current.reports, { personId, reason: reason.trim(), details: details.trim(), createdAt: new Date().toISOString() }] }));
    notify('Reporte guardado', 'La información se conservó en este navegador hasta conectar la API de reportes.');
  }, [notify]);
  const setPaused = useCallback((paused: boolean) => {
    setStore(current => ({ ...current, discoveryPaused: paused }));
    notify(paused ? 'Descubrimiento pausado' : 'Descubrimiento activado');
  }, [notify]);
  const setNotifications = useCallback((enabled: boolean) => setStore(current => ({ ...current, notificationsEnabled: enabled })), []);
  const resetDiscovery = useCallback(() => {
    setStore(current => ({ ...current, reactions: [] }));
    notify('Historias actualizadas');
  }, [notify]);
  const deleteAccount = useCallback(() => {
    setStore(freshStore());
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
    notify('Datos locales eliminados', 'Se eliminó la información de esta versión del navegador.');
  }, [notify]);
  const unreadCount = useCallback((matchId: string) => store.messages.filter(m => m.matchId === matchId && m.from !== 'me' && !m.read).length, [store.messages]);
  const getMessages = useCallback((matchId: string) => store.messages.filter(m => m.matchId === matchId).sort((a, b) => a.at.localeCompare(b.at)), [store.messages]);

  const visibleMatches = useMemo(() => store.matches.filter(m => !store.blockedIds.includes(m.personId)), [store.matches, store.blockedIds]);
  const discoverable = useMemo(() => PEOPLE.filter(p => store.user && canSeeEachOther(p, store.user) && !store.blockedIds.includes(p.id) && !store.reactions.some(r => r.personId === p.id) && !store.matches.some(m => m.personId === p.id)), [store.blockedIds, store.reactions, store.matches, store.user]);

  return <Context.Provider value={{
    store, user: store.user, toasts, people: PEOPLE, discoverable, visibleMatches,
    register, login, logout, saveProfile, reactTo, sendMessage, markRead, blockUser, reportUser,
    setPaused, setNotifications, resetDiscovery, deleteAccount, notify, removeToast, unreadCount, getMessages, unblockUser,
  }}>{children}</Context.Provider>;
}

// El hook comparte módulo con su provider intencionalmente.
// eslint-disable-next-line react-refresh/only-export-components
export function useExperience(): ExperienceContextValue {
  const context = useContext(Context);
  if (!context) throw new Error('useExperience debe usarse dentro de ExperienceProvider');
  return context;
}
