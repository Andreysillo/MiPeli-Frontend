import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, FolderOpen, PencilSimple, Plus, SignOut, Trash, WarningCircle } from '@phosphor-icons/react';
import { usesPassword } from '../auth';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import Field from '../components/Field';
import { posterAt, type Movie } from '../data';
import { MAX_NAME, knownMovies, loadMovies, type Run } from '../history';
import type { Strings } from '../i18n';
import { useApp } from '../store';
import { useFieldErrors } from '../useFieldErrors';
import { useRemote } from '../useRemote';

const MAX_THUMBS = 5;
const askIcon = { deleteRun: Trash, openRun: FolderOpen };

type Ask = { kind: keyof typeof askIcon; id: string };
type CardProps = Readonly<{ run: Run; movies: Record<string, Movie>; onOpen: () => void; onDelete: () => void; onRename: (name: string) => void }>;

// Una encuesta guardada: cuándo se hizo, su nombre (el que le puso el usuario o, si no, el ánimo elegido), una muestra de lo que salió y sus acciones
function RunCard({ run, movies, onOpen, onDelete, onRename }: CardProps) {
  const { st, t } = useApp();
  const { answers } = run;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const date = new Intl.DateTimeFormat(st.lang, { dateStyle: 'medium', timeStyle: 'short' }).format(run.at);
  const auto = answers.moods.map(k => t.moodNames[k].name).join(' · ');
  const title = run.name || auto;
  const meta = [t.runMovies(run.titles.length), t.companyNames[answers.company], answers.maxRuntime ? t.timeOption(answers.maxRuntime) : null].filter(Boolean).join(' · ');
  // run.titles son ids de TMDB; mientras llegan sus datos (o si TMDB ya no la tiene) esa miniatura no se dibuja
  const thumbs = run.titles.slice(0, MAX_THUMBS).flatMap(id => movies[id] ?? []);

  // Al abrir el campo se selecciona el nombre actual; al cerrarlo el foco vuelve al lápiz (que se dibuja de nuevo)
  useEffect(() => {
    if (editing) { input.current?.focus(); input.current?.select(); }
    else if (wasEditing.current) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const start = () => { setDraft(title); setEditing(true); };
  // Vacío, o igual al título automático, no guarda un nombre: sigue el automático (y se traduce al cambiar de idioma)
  const finish = (save: boolean) => {
    if (save) onRename(draft.trim() === auto ? '' : draft);
    setEditing(false);
  };

  return (
    <li data-reveal className="mp-card mp-run">
      <div className="mp-run-thumbs" aria-hidden>
        {thumbs.map(m => <img key={m.id} src={posterAt(m, 92)} alt="" width={400} height={600} loading="lazy" />)}
      </div>
      <div className="mp-stack" style={{ gap: 6, minWidth: 0 }}>
        <p className="mp-kicker tnum">{date}</p>
        {editing ? (
          <form className="mp-run-edit" onSubmit={e => { e.preventDefault(); finish(true); }}>
            <input ref={input} className="mp-input" value={draft} maxLength={MAX_NAME} aria-label={t.runNameLabel} autoComplete="off"
              onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') finish(false); }} />
            <Button type="submit" size="sm" variant="secondary">{t.runSave}</Button>
            <Button size="sm" variant="ghost" onClick={() => finish(false)}>{t.runCancel}</Button>
          </form>
        ) : (
          <div className="mp-run-title">
            <h3 className="mp-h3">{title}</h3>
            <button ref={editButton} className="mp-icon-btn" onClick={start} title={t.runRename} aria-label={`${t.runRename}: ${title}`}>
              <PencilSimple size={18} aria-hidden />
            </button>
          </div>
        )}
        <p className="mp-label">{meta}</p>
      </div>
      <div className="mp-run-actions">
        <Button variant="secondary" size="sm" icon={<ArrowRight size={18} aria-hidden />} onClick={onOpen} aria-label={`${t.runOpen}, ${title}`}>{t.runOpen}</Button>
        <Button variant="ghost" size="sm" icon={<Trash size={18} aria-hidden />} onClick={onDelete} aria-label={`${t.runDelete}, ${title}`}>{t.runDelete}</Button>
      </div>
    </li>
  );
}

type ListProps = Readonly<{
  movies: Record<string, Movie>; onOpen: (id: string) => void; onDelete: (id: string) => void; onRename: (id: string, name: string) => void; onRetry: () => void;
}>;

// La lista según lo que se sabe: cargando, falló (con reintentar), vacía o las tarjetas
function RunList({ movies, onOpen, onDelete, onRename, onRetry }: ListProps) {
  const { st, t } = useApp();
  if (st.runsStatus === 'loading' || st.runsStatus === 'idle') return <p className="mp-label" role="status">{t.runsLoading}</p>;
  if (st.runsStatus === 'failed') {
    return (
      <div className="mp-card mp-stack" style={{ padding: 24, gap: 12, alignItems: 'flex-start' }}>
        <p className="mp-h3" role="alert">{t.runsFailed}</p>
        <Button variant="secondary" size="sm" onClick={onRetry}>{t.retry}</Button>
      </div>
    );
  }
  if (st.runs.length === 0) {
    return (
      <div data-reveal className="mp-card mp-stack" style={{ padding: 24, gap: 12, alignItems: 'flex-start' }}>
        <p className="mp-h3">{t.runsEmpty}</p>
        <p className="mp-label">{t.runsEmptyHint}</p>
      </div>
    );
  }
  return (
    <ul className="mp-runs">
      {st.runs.map(run => (
        <RunCard key={run.id} run={run} movies={movies} onOpen={() => onOpen(run.id)} onDelete={() => onDelete(run.id)} onRename={name => onRename(run.id, name)} />
      ))}
    </ul>
  );
}

// Qué decir si no se pudo borrar la cuenta. Cerrar la ventana de Google es cancelar: no se dice nada
const SILENT = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);
function deleteError(t: Strings, e: unknown) {
  const code = (e as { code?: string }).code ?? '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') return t.deleteWrongPassword;
  if (code === 'auth/user-mismatch') return t.deleteOtherAccount;
  if (code === 'auth/popup-blocked') return t.popupBlocked;
  if (SILENT.has(code)) return '';
  return t.authErrors[code as keyof Strings['authErrors']] ?? t.deleteFailed;
}

// Borrar la cuenta: <dialog> nativo como ConfirmDialog (Esc o clic fuera cancela) más la confirmación que pide Firebase:
// la contraseña si entró con correo, o elegir otra vez la cuenta si entró con Google
function DeleteAccountDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const { deleteAccount, t } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const withPassword = usesPassword();
  const [password, setPassword] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const fields = useFieldErrors();

  useEffect(() => {
    const dialog = ref.current!;
    const cancel = () => close.current();
    const outside = (e: MouseEvent) => { if (e.target === dialog) cancel(); };
    dialog.showModal();
    dialog.addEventListener('close', cancel);
    dialog.addEventListener('click', outside);
    return () => { dialog.removeEventListener('close', cancel); dialog.removeEventListener('click', outside); dialog.close(); };
  }, []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setError('');
    if (!fields.check(form)) return;
    setWorking(true);
    deleteAccount(withPassword ? password : undefined).catch((err: unknown) => {
      const message = deleteError(t, err);
      if (message === t.deleteFailed) console.error(err); // una contraseña mal escrita no es un error de la app
      if (message === t.deleteWrongPassword) fields.fail(form, { password: message });
      else setError(message);
      setWorking(false);
    });
  };

  return (
    <dialog ref={ref} className="mp-confirm" aria-labelledby="delete-title" aria-describedby="delete-text">
      <span className="mp-icon-tile"><Trash size={22} weight="duotone" aria-hidden /></span>
      <h2 id="delete-title" className="mp-confirm-title">{t.deleteTitle}</h2>
      <p id="delete-text" className="mp-confirm-text">{t.deleteText}</p>
      <form className="mp-stack" style={{ gap: 14 }} onSubmit={submit} noValidate>
        {withPassword ? (
          <Field id="delete-password" label={t.deletePassword} error={fields.errors.password}>
            <input {...fields.aria('delete-password', 'password')} type="password" className="mp-input" value={password} onChange={e => { setPassword(e.target.value); fields.clear('password'); }}
              autoComplete="current-password" required />
          </Field>
        ) : <p className="mp-confirm-text">{t.deleteGoogle}</p>}
        {error && <p role="alert" className="mp-error"><WarningCircle size={18} weight="fill" aria-hidden />{error}</p>}
        <div className="mp-confirm-actions">
          <Button type="button" variant="secondary" onClick={onClose}>{t.cancel}</Button>
          <Button type="submit" disabled={working} aria-busy={working}>{withPassword ? t.deleteAccount : t.deleteWithGoogle}</Button>
        </div>
      </form>
    </dialog>
  );
}

// Mi perfil: las encuestas guardadas de la cuenta (para volver a ver sus recomendaciones), cerrar sesión y borrar la cuenta
export default function Profile() {
  const { st, set, go, startSurvey, openRun, deleteRun, renameRun, retryRuns, t } = useApp();
  // Las miniaturas de todas las tarjetas, en una sola tanda (GET /movies); si fallan, las tarjetas salen sin ellas
  const thumbIds = [...new Set(st.runs.flatMap(r => r.titles.slice(0, MAX_THUMBS)))];
  const thumbs = useRemote(() => loadMovies(thumbIds, st.lang), `${st.lang}:${thumbIds.join(',')}`, () => knownMovies(thumbIds, st.lang));
  const movies = thumbs.data ?? {};
  const [ask, setAsk] = useState<Ask | null>(null);
  const [deleting, setDeleting] = useState(false);
  const who = st.user || null;
  const modal = ask && { ...t.runConfirm[ask.kind], Icon: askIcon[ask.kind] };

  // Abrir una guardada pisa las respuestas de la encuesta a medias: antes se pregunta
  const open = (id: string) => {
    if (st.questActive) setAsk({ kind: 'openRun', id });
    else openRun(id);
  };
  const accept = () => {
    if (ask?.kind === 'openRun') openRun(ask.id);
    else if (ask) deleteRun(ask.id);
    setAsk(null);
  };

  // Firebase aún no dijo si hay sesión (o ya la hay y faltan sus datos): solo el título, para no mostrar "inicia sesión" a quien sí la tiene
  if (!st.authReady || (st.loggedIn && !st.uid)) {
    return (
      <section className="mp-screen">
        <div className="mp-content mp-container mp-page"><h1 className="mp-title">{t.myProfile}</h1></div>
      </section>
    );
  }

  // Sin sesión no hay perfil: se explica qué se gana y se vuelve aquí después de entrar
  if (!st.loggedIn) {
    return (
      <section className="mp-screen">
        <div className="mp-content mp-container mp-page mp-stack mp-narrow" style={{ gap: 20 }}>
          <h1 data-reveal className="mp-title">{t.saveTitle}</h1>
          <p data-reveal className="mp-lead">{t.saveText}</p>
          <div data-reveal><Button onClick={() => set({ returnTo: 'profile', screen: 'login' })}>{t.saveCta}<ArrowRight size={18} weight="bold" aria-hidden /></Button></div>
        </div>
      </section>
    );
  }

  return (
    <section className="mp-screen">
      <div className="mp-content mp-container mp-page mp-stack" style={{ gap: 40 }}>
        <div className="mp-stack" style={{ gap: 10 }}>
          <p data-reveal className="mp-kicker">{t.accountKick}</p>
          <h1 data-reveal className="mp-title">{t.hi(st.user)}</h1>
          {st.email && <p data-reveal className="mp-lead" translate="no">{st.email}</p>}
          {/* Con una encuesta a medias: retomarla es lo principal y empezar otra pide confirmación (aviso 'restart') */}
          {st.questActive ? (
            <div data-reveal className="mp-row" style={{ marginTop: 14 }}>
              <Button onClick={() => go('quest')}>{t.continueSurvey}<ArrowRight size={18} weight="bold" aria-hidden /></Button>
              <Button variant="secondary" icon={<Plus size={18} aria-hidden />} onClick={() => set({ confirm: 'restart' })}>{t.runStart}</Button>
            </div>
          ) : (
            <div data-reveal className="mp-row" style={{ marginTop: 14 }}>
              <Button icon={<Plus size={18} weight="bold" aria-hidden />} onClick={startSurvey}>{t.runStart}</Button>
            </div>
          )}
        </div>

        <div className="mp-stack" style={{ gap: 16 }}>
          <div data-reveal className="mp-stack" style={{ gap: 6 }}>
            <h2 className="mp-h3">{t.myRuns}</h2>
            <p className="mp-label">{t.runsHint}</p>
          </div>
          <RunList movies={movies} onOpen={open} onDelete={id => setAsk({ kind: 'deleteRun', id })} onRename={renameRun} onRetry={retryRuns} />
        </div>

        <div data-reveal className="mp-card mp-stack" style={{ padding: 24, gap: 12, alignItems: 'flex-start' }}>
          <h2 className="mp-h3">{t.accountLabel}</h2>
          <div className="mp-row">
            <Button variant="secondary" size="sm" icon={<SignOut size={18} aria-hidden />} onClick={() => set({ confirm: 'signout' })}>{t.signOut}</Button>
            <Button variant="ghost" size="sm" icon={<Trash size={18} aria-hidden />} onClick={() => setDeleting(true)}>{t.deleteAccount}</Button>
          </div>
        </div>
      </div>

      {modal && (
        <ConfirmDialog icon={<modal.Icon size={22} weight="duotone" aria-hidden />} title={modal.title(who)} text={modal.text}
          confirmLabel={modal.ok} cancelLabel={modal.cancel} onConfirm={accept} onCancel={() => setAsk(null)} />
      )}
      {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
    </section>
  );
}
