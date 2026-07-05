import { useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  RiCheckboxMultipleBlankLine as Copy,
  RiSubtractLine as Minus,
  RiCheckboxBlankLine as Square,
  RiCloseLine as X,
} from "@remixicon/react";
import { ActionTooltip } from "@/components/shared/action-tooltip";

export function TitleBar() {
  const [maximized, setMaximized] = useState(false);
  const win = getCurrentWindow();

  const toggleMaximize = async () => {
    await win.toggleMaximize();
    setMaximized(await win.isMaximized());
  };

  return (
    <header
      data-tauri-drag-region
      className="flex h-10 shrink-0 select-none items-center justify-between pl-4"
    >
      <div data-tauri-drag-region className="flex items-center gap-2 text-xs text-fg-dim">
        <img src="/icon.svg" alt="" className="size-4" />
        <span className="font-medium text-fg">CodeCanvas</span>
      </div>
      <div className="flex h-full">
        <ActionTooltip label="Minimize" side="bottom">
          <button
            className="flex h-full w-11 items-center justify-center text-fg-dim hover:bg-panel-hover hover:text-fg"
            onClick={() => void win.minimize()}
            aria-label="Minimize"
          >
            <Minus className="size-3.5" />
          </button>
        </ActionTooltip>
        <ActionTooltip label={maximized ? "Restore" : "Maximize"} side="bottom">
          <button
            className="flex h-full w-11 items-center justify-center text-fg-dim hover:bg-panel-hover hover:text-fg"
            onClick={() => void toggleMaximize()}
            aria-label="Maximize"
          >
            {maximized ? <Copy className="size-3 -scale-x-100" /> : <Square className="size-3" />}
          </button>
        </ActionTooltip>
        <ActionTooltip label="Close" side="bottom">
          <button
            className="flex h-full w-11 items-center justify-center text-fg-dim hover:bg-err hover:text-white"
            onClick={() => void win.close()}
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </ActionTooltip>
      </div>
    </header>
  );
}
