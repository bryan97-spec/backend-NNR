import type { InputHTMLAttributes, ReactNode } from 'react';

export type FieldProps = {
  label: string;
  children?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>;

export function Field({ label, children, ...inputProps }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      {children ?? <input {...inputProps} />}
    </label>
  );
}
