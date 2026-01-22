import type { ReactNode } from 'react';

export type PanelProps = {
  title: string;
  description?: string;
  badge?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
};

export function Panel({ title, description, badge, action, children }: PanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>{title}</h2>
          {description ? <p className="muted">{description}</p> : null}
        </div>
        {action}
        {badge}
      </div>
      {children}
    </section>
  );
}
