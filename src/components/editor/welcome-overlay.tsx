import {
  RiFolderOpenLine as FolderOpen,
  RiSearchLine as Search,
  RiTerminalBoxLine as TerminalSquare,
} from "@remixicon/react";

export function WelcomeOverlay() {
  const hints = [
    { icon: Search, label: "Go to File", keys: "Ctrl P" },
    { icon: FolderOpen, label: "Command Palette", keys: "Ctrl Shift P" },
    { icon: TerminalSquare, label: "Toggle Terminal", keys: "Ctrl J" },
  ];
  return (
    <div className="absolute inset-0 flex select-none flex-col items-center justify-center gap-6 bg-panel">
      <div className="flex flex-col items-center gap-3">
        <img src="/icon.svg" alt="" className="size-16 opacity-90" />
        <div className="text-2xl font-semibold tracking-wide text-fg-dim/60">CodeCanvas</div>
      </div>
      <div className="flex flex-col gap-2.5">
        {hints.map(({ icon: Icon, label, keys }) => (
          <div key={label} className="flex items-center justify-between gap-8 text-xs">
            <span className="flex items-center gap-2 text-fg-dim">
              <Icon className="size-3.5" />
              {label}
            </span>
            <span className="flex gap-1">
              {keys.split(" ").map((k) => (
                <kbd
                  key={k}
                  className="rounded-[6px] border border-border-hi bg-panel-hover px-1.5 py-0.5 font-mono text-[10px] text-fg-dim"
                >
                  {k}
                </kbd>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
