import type { ReactNode } from 'react';
import { WarningCircle } from '@phosphor-icons/react';

type Props = Readonly<{ id: string; label: string; error?: string; hint?: string; children: ReactNode }>;

// Un campo de formulario: etiqueta, control y debajo su aviso (o la pista, si no hay error). El control apunta a ese texto con
// aria-describedby={`${id}-note`} (ver useFieldErrors)
export default function Field({ id, label, error, hint, children }: Props) {
  return (
    <div className="mp-fieldcol">
      <label htmlFor={id} className="mp-label">{label}</label>
      {children}
      {error && <p id={`${id}-note`} className="mp-field-error"><WarningCircle size={16} weight="fill" aria-hidden />{error}</p>}
      {!error && hint && <span id={`${id}-note`} className="mp-label">{hint}</span>}
    </div>
  );
}
