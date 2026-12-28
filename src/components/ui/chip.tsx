type ChipProps = {
  children: React.ReactNode;
  className?: string;
};

export function Chip({ children, className = "" }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-xs font-medium uppercase tracking-[0.12em] text-[var(--text-soft)] ${className}`}
    >
      {children}
    </span>
  );
}
