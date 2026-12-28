import type { User } from 'firebase/auth';

// La sesión, sin el SDK de Firebase dentro: firebase.ts se descarga aparte, en cuanto la app abre, para que la portada no lo espere.
// Todo lo demás de la app usa estas funciones y nunca firebase.ts directamente.
type Sdk = typeof import('./firebase');

// Sin .env la app funciona igual; solo el inicio de sesión avisa que no puede
export const authEnabled = !!process.env.FIREBASE_API_KEY;

let loaded: Sdk | undefined;
let watcher: ((user: User | null) => void) | undefined;
async function sdk(): Promise<Sdk> {
  if (!authEnabled) throw new Error('Firebase sin configurar: copia .env.example a .env');
  const fb = await import('./firebase');
  if (!loaded) {
    loaded = fb;
    fb.onUserChange(user => watcher?.(user));
  }
  return fb;
}

// Avisa quién tiene la sesión, y cada vez que cambia. Si la descarga falla se sigue como invitado: iniciar sesión la vuelve a intentar
export function onUserChange(cb: (user: User | null) => void) {
  if (!authEnabled) return () => {};
  watcher = cb;
  sdk().catch(e => { console.error(e); watcher?.(null); });
  return () => { watcher = undefined; };
}

export const signInWithGoogle = async () => (await sdk()).signInWithGoogle();
export const signInWithEmail = async (email: string, password: string) => (await sdk()).signInWithEmail(email, password);
export const registerWithEmail = async (name: string, email: string, password: string) => (await sdk()).registerWithEmail(name, email, password);
export const resetPassword = async (email: string, lang: string) => (await sdk()).resetPassword(email, lang);
export const signOutUser = async () => (await sdk()).signOutUser();
export const idToken = async () => (await sdk()).idToken();
export const confirmIdentity = async (password?: string) => (await sdk()).confirmIdentity(password);
export const deleteCurrentUser = async () => (await sdk()).deleteCurrentUser();
export const usesPassword = () => !!loaded?.usesPassword(); // con sesión abierta ya está cargado

// Nombre corto para saludar: el primer nombre, o la parte del correo antes de la @
export const firstName = (u: User) => u.displayName?.split(' ')[0] || u.email?.split('@')[0] || '';
