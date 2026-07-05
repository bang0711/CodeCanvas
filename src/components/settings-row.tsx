export function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-2">
      <div>
        <p className="text-[13px] text-fg">{label}</p>
        {hint && <p className="text-[11px] text-fg-dim">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
