import type { ReactNode } from 'react';

export type CodeBlockProps = {
  children: ReactNode;
  className?: string;
};

export function CodeBlock({ children, className = '' }: CodeBlockProps) {
  return (
    <div className={`code-block${className ? ` ${className}` : ''}`}>
      <pre>{children}</pre>
    </div>
  );
}
