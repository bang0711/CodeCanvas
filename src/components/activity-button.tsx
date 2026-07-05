import { cn } from "@/lib/utils";
import { ActionTooltip } from "@/components/shared/action-tooltip";

export function ActivityButton({
  label,
  active,
  onClick,
  side = "right",
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  side?: "top" | "right" | "bottom" | "left";
  children: React.ReactNode;
}) {
  return (
    <ActionTooltip label={label} side={side}>
      <button
        className={cn(
          "flex size-8 items-center justify-center rounded-full transition-colors",
          active
            ? "bg-accent/15 text-accent"
            : "text-fg-dim hover:bg-panel-hover hover:text-fg",
        )}
        onClick={onClick}
        aria-label={label}
       >
        {children}
      </button>
    </ActionTooltip>
  );
}
