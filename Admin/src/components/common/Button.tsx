import type { ButtonHTMLAttributes } from 'react';

const VARIANT_CLASS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'primary',
  ghost: 'ghost'
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost';
};

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  const variantClass = VARIANT_CLASS[variant];
  const combinedClassName = `${variantClass}${className ? ` ${className}` : ''}`;

  return <button type="button" className={combinedClassName} {...props} />;
}
