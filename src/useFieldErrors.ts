import { useState } from 'react';
import type { Strings } from './i18n';
import { useApp } from './store';

type Errors = Record<string, string>; // por `name` del campo; '' marca el campo sin texto propio

const problem = (el: HTMLInputElement, t: Strings) => {
  const { missing, noAt, badEmail, short } = t.fieldErrors;
  const value = el.value.trim();
  if (el.required && !value) return missing[el.name as keyof typeof missing];
  if (el.type === 'email' && !value.includes('@')) return noAt;
  if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return badEmail;
  if (el.value.length < el.minLength) return short(el.minLength);
  return undefined;
};

const shake = (el: HTMLElement) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const x = [0, -9, 8, -6, 4, -2, 0].map(px => ({ transform: `translateX(${px}px)` }));
  (el.closest<HTMLElement>('.mp-pass') ?? el).animate(x, { duration: 420, easing: 'ease-out' });
};

// Los avisos de los formularios, con el estilo del sitio en vez de los globos del navegador (el <form> lleva noValidate).
// Las reglas siguen en el HTML (required, type, minLength): aquí solo se leen
export function useFieldErrors() {
  const { t } = useApp();
  const [errors, setErrors] = useState<Errors>({});

  // Marca los campos, los sacude y lleva el foco al primero. También para lo que rechaza Firebase
  const fail = (form: HTMLFormElement, found: Errors) => {
    setErrors(found);
    const inputs = Object.keys(found).map(name => form.elements.namedItem(name) as HTMLInputElement);
    inputs.forEach(shake);
    inputs[0]?.focus();
  };
  const check = (form: HTMLFormElement) => {
    const found: Errors = {};
    for (const el of form.elements) {
      const text = el instanceof HTMLInputElement && problem(el, t);
      if (text) found[(el as HTMLInputElement).name] = text;
    }
    fail(form, found);
    return Object.keys(found).length === 0;
  };
  // Al corregir un campo su aviso se va
  const clear = (name: string) => setErrors(({ [name]: _, ...rest }) => rest);
  const aria = (id: string, name: string) => ({ id, name, 'aria-invalid': name in errors || undefined, 'aria-describedby': `${id}-note` });
  return { errors, check, fail, clear, aria, reset: () => setErrors({}) };
}
