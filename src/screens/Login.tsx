import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, EnvelopeSimple, Eye, EyeSlash, UserCircle, WarningCircle } from '@phosphor-icons/react';
import Button from '../components/Button';
import Field from '../components/Field';
import GoogleG from '../components/GoogleG';
import PosterWall from '../components/PosterWall';
import { firstName, registerWithEmail, resetPassword, signInWithEmail } from '../auth';
import { useFieldErrors } from '../useFieldErrors';
import { useGoogleSignIn } from '../useGoogleSignIn';
import { useApp } from '../store';
import type { Strings } from '../i18n';

type Mode = 'login' | 'register' | 'reset';

// Los códigos de error de Firebase se traducen a un texto que dice qué hacer; los desconocidos caen en el mensaje genérico
const errorText = (t: Strings, e: { code?: string }) => t.authErrors[e.code as keyof Strings['authErrors']] ?? t.loginError;
// Los que son culpa de un campo se muestran en él (el primero lleva el texto); los demás, en el recuadro de abajo
const errorFields: Record<string, string[]> = {
  'auth/invalid-email': ['email'], 'auth/email-already-in-use': ['email'], 'auth/weak-password': ['password'], 'auth/invalid-credential': ['password', 'email'],
};

// Inicio de sesión y registro con correo y contraseña (Firebase Authentication)
export default function Login() {
  const { st, set, enterSurvey, t } = useApp();
  const { busy: googleBusy, google } = useGoogleSignIn();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const fields = useFieldErrors();
  const [working, setWorking] = useState(false);
  const [sent, setSent] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const register = mode === 'register';
  const reset = mode === 'reset';

  const switchMode = (next: Mode) => { setMode(next); setError(''); fields.reset(); setSent(false); };
  const failed = (form: HTMLFormElement, err: { code?: string }) => {
    const names = errorFields[err.code ?? ''];
    if (names) fields.fail(form, Object.fromEntries(names.map((n, i) => [n, i === 0 ? errorText(t, err) : ''])));
    else setError(errorText(t, err));
    if (!err.code) console.error(err);
  };

  // Al abrir "¿Olvidaste tu contraseña?" el foco va directo al correo
  useEffect(() => { if (reset) emailRef.current?.focus(); }, [reset]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setError('');
    if (!fields.check(form)) return;
    setWorking(true);
    const done = register
      ? registerWithEmail(name.trim(), email.trim(), password).then(firstName)
      : signInWithEmail(email.trim(), password).then(cred => firstName(cred.user));
    done
      .then(user => { set({ loggedIn: true, user }); enterSurvey(); })
      .catch((err: { code?: string }) => failed(form, err))
      .finally(() => setWorking(false));
  };

  // Firebase no revela si el correo existe: el aviso es el mismo en ambos casos
  const sendReset = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setError('');
    if (!fields.check(form)) return;
    setWorking(true);
    resetPassword(email.trim(), st.lang)
      .then(() => setSent(true))
      .catch((err: { code?: string }) => failed(form, err))
      .finally(() => setWorking(false));
  };

  const emailField = (
    <Field id="auth-email" label={t.emailLabel} error={fields.errors.email}>
      <input {...fields.aria('auth-email', 'email')} ref={emailRef} type="email" className="mp-input" value={email} onChange={e => { setEmail(e.target.value); fields.clear('email'); }}
        autoComplete="email" spellCheck={false} required />
    </Field>
  );
  const errorBox = error && <p role="alert" className="mp-error"><WarningCircle size={18} weight="fill" aria-hidden />{error}</p>;
  const backBtn = (onClick: () => void) => (
    <div data-reveal><Button variant="ghost" size="sm" icon={<ArrowLeft size={18} aria-hidden />} onClick={onClick} style={{ marginLeft: -14 }}>{t.back}</Button></div>
  );

  // Mini sección para restablecer la contraseña: solo el correo y, al enviarlo, el aviso de revisar el spam
  if (reset) {
    return (
      <section className="mp-screen">
        <PosterWall scrim="radial-gradient(60% 80% at 50% 52%,rgba(var(--paper),.94),rgba(var(--paper),.45) 68%,transparent)" />
        <div className="mp-content mp-container mp-page" style={{ pointerEvents: 'none' }}>
          <div className="mp-auth">
            {backBtn(() => switchMode('login'))}
            <h1 className="mp-title">{sent ? t.resetSentTitle : t.resetTitle}</h1>
            {sent ? (
              <div className="mp-card mp-auth-form">
                <p className="mp-lead"><EnvelopeSimple size={22} aria-hidden style={{ verticalAlign: '-4px', marginRight: 8 }} />{t.resetSent}</p>
                <p className="mp-label">{t.resetSpam}</p>
                <Button block onClick={() => switchMode('login')}>{t.backToLogin}<ArrowRight size={18} weight="bold" aria-hidden /></Button>
              </div>
            ) : (
              <>
                <p className="mp-lead">{t.resetLead}</p>
                <form className="mp-card mp-auth-form" onSubmit={sendReset} noValidate>
                  {emailField}
                  {errorBox}
                  <Button type="submit" block disabled={working} aria-busy={working}>{t.resetSubmit}<ArrowRight size={18} weight="bold" aria-hidden /></Button>
                  <p className="mp-label">{t.resetSpam}</p>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mp-screen">
      <PosterWall scrim="radial-gradient(60% 80% at 50% 52%,rgba(var(--paper),.94),rgba(var(--paper),.45) 68%,transparent)" />
      {/* El contenedor deja pasar el cursor para que el mural reaccione; solo el formulario lo recibe */}
      <div className="mp-content mp-container mp-page" style={{ pointerEvents: 'none' }}>
        <div className="mp-auth">
          {/* Atrás vuelve adonde estaba (p. ej. los resultados de un invitado que quería guardarlos) o a la landing */}
          {backBtn(() => set({ screen: st.returnTo ?? 'welcome', returnTo: null }))}
          <h1 data-reveal className="mp-title">{register ? t.registerTitle : t.loginTitle}</h1>
          <p data-reveal className="mp-lead">{t.loginBenefit}</p>

          {/* Primero los accesos de un toque; el correo, para quien lo prefiera, debajo */}
          <div data-reveal className="mp-stack" style={{ gap: 8 }}>
            <Button variant="google" block icon={<GoogleG />} onClick={google} disabled={googleBusy} aria-busy={googleBusy}>{t.google}</Button>
            <Button variant="secondary" block icon={<UserCircle size={20} aria-hidden />} onClick={enterSurvey}>{t.guest}</Button>
            <p className="mp-label" style={{ textAlign: 'center' }}>{t.guestNote}</p>
          </div>
          <p data-reveal className="mp-or" aria-hidden>{t.or}</p>

          <div data-reveal className="mp-seg" role="group" aria-label={t.loginTitle}>
            <button type="button" aria-pressed={!register} onClick={() => switchMode('login')}>{t.tabLogin}</button>
            <button type="button" aria-pressed={register} onClick={() => switchMode('register')}>{t.tabRegister}</button>
          </div>

          <form data-reveal className="mp-card mp-auth-form" onSubmit={submit} noValidate>
            {register && (
              <Field id="auth-name" label={t.nameLabel} error={fields.errors.name}>
                <input {...fields.aria('auth-name', 'name')} className="mp-input" value={name} onChange={e => { setName(e.target.value); fields.clear('name'); }} autoComplete="name" required />
              </Field>
            )}
            {emailField}
            <Field id="auth-password" label={t.passwordLabel} error={fields.errors.password} hint={register ? t.passwordHint : undefined}>
              <div className="mp-pass">
                <input {...fields.aria('auth-password', 'password')} type={show ? 'text' : 'password'} className="mp-input" value={password} onChange={e => { setPassword(e.target.value); fields.clear('password'); }}
                  autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 6 : undefined} required />
                <button type="button" className="mp-eye" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? t.hidePassword : t.showPassword}>
                  {show ? <EyeSlash size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                </button>
              </div>
            </Field>

            {errorBox}

            <Button type="submit" block disabled={working} aria-busy={working}>{register ? t.submitRegister : t.submitLogin}<ArrowRight size={18} weight="bold" aria-hidden /></Button>
            {!register && <button type="button" className="mp-linkbtn" onClick={() => switchMode('reset')}>{t.forgot}</button>}
          </form>
        </div>
      </div>
    </section>
  );
}
