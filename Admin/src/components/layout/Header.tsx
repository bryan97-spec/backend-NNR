import type { ReactNode } from 'react';

export type HeaderProps = {
  left: ReactNode;
  right?: ReactNode;
};

export function Header({ left, right }: HeaderProps) {
  return (
    <header className="hero">
      <div>{left}</div>
      {right}
    </header>
  );
}
