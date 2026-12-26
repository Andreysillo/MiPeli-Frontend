import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider, GoogleAuthProvider, createUserWithEmailAndPassword, deleteUser, getAuth, onAuthStateChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup,
  signOut, updateProfile, type User,
} from 'firebase/auth';

// Inicio de sesión con Google y con correo y contraseña vía Firebase Authentication. No depende del backend: Firebase guarda la sesión en el navegador.
// Para las encuestas guardadas, el frontend le manda al backend el ID token (idToken) y él lo verifica con Firebase Admin.
const config = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  appId: process.env.FIREBASE_APP_ID,
};
// Sin .env la app funciona igual; solo el inicio de sesión avisa que no puede
const auth = config.apiKey ? getAuth(initializeApp(config)) : null;
export const authEnabled = !!auth;
const unconfigured = () => Promise.reject(new Error('Firebase sin configurar: copia .env.example a .env'));

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' }); // siempre muestra el selector de cuentas

export const signInWithGoogle = () => (auth ? signInWithPopup(auth, google) : unconfigured());
export const signInWithEmail = (email: string, password: string) => (auth ? signInWithEmailAndPassword(auth, email, password) : unconfigured());
// El correo de Firebase sale en el idioma de la interfaz (languageCode), no siempre en inglés
export function resetPassword(email: string, lang: string) {
  if (!auth) return unconfigured();
  auth.languageCode = lang;
  return sendPasswordResetEmail(auth, email);
}
export const signOutUser = () => (auth ? signOut(auth) : Promise.resolve());
// Firebase lo renueva solo cuando está por vencer
export const idToken = () => auth?.currentUser?.getIdToken() ?? Promise.reject(new Error('Sin sesión'));
export const onUserChange = (cb: (user: User | null) => void) => (auth ? onAuthStateChanged(auth, cb) : () => {});

// Crea la cuenta y le pone nombre (Firebase no lo pide al registrar). Devuelve el usuario ya con su nombre.
export async function registerWithEmail(name: string, email: string, password: string) {
  if (!auth) return unconfigured();
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  return user;
}

// Nombre corto para saludar: el primer nombre, o la parte del correo antes de la @
export const firstName = (u: User) => u.displayName?.split(' ')[0] || u.email?.split('@')[0] || '';

// Borrar la cuenta pide haber entrado hace poco: antes se confirma quién es, con la contraseña o eligiendo otra vez la cuenta de Google
export const usesPassword = () => !!auth?.currentUser?.providerData.some(p => p.providerId === 'password');
export async function confirmIdentity(password?: string) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Sin sesión');
  if (password === undefined) await reauthenticateWithPopup(user, google);
  else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
}
export const deleteCurrentUser = () => (auth?.currentUser ? deleteUser(auth.currentUser) : Promise.reject(new Error('Sin sesión')));
