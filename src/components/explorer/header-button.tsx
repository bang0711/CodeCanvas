import { ActionTooltip } from "@/components/shared/action-tooltip";

export function HeaderButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <ActionTooltip label={title}>
      <button
        aria-label={title}
        onClick={onClick}
        className="flex size-6 items-center justify-center rounded-[6px] text-fg-dim hover:bg-panel-hover hover:text-fg"
      >
        {children}
      </button>
    </ActionTooltip>
  );
}
