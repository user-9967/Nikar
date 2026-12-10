import React from 'react';

export const CreatorFooter: React.FC = () => (
  <footer className="py-4 text-center">
    <p
      className="font-mono-stats inline-flex flex-wrap items-center justify-center gap-2 text-[11px]"
      style={{ color: 'var(--text-muted)' }}
    >
      <span>
        &copy; 2026 Built by{' '}
        <strong className="font-bold" style={{ color: 'var(--text-primary)' }}>
          Ismail Shah
        </strong>
      </span>
      <span>&middot;</span>
      <span
        className="rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        IB products
      </span>
    </p>
  </footer>
);
