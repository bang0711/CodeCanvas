import {
  RiFileCopyLine as Files,
  RiSearchLine as Search,
  RiPuzzle2Line as Puzzle,
  RiSettings3Line as Settings,
  RiTerminalBoxLine as TerminalSquare,
} from "@remixicon/react";
import { useUiStore } from "@/stores/ui";
import { ActivityButton } from "@/components/activity-button";

/** Horizontal action strip sitting on top of the sidebar (VS Code "top" mode). */
export function ActivityBar() {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const sidebarView = useUiStore((s) => s.sidebarView);
  const terminalOpen = useUiStore((s) => s.terminalOpen);
  const showSidebarView = useUiStore((s) => s.showSidebarView);
  const toggleTerminal = useUiStore((s) => s.toggleTerminal);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);

  return (
    <div className="flex shrink-0 items-center justify-between border-b border-border-lo px-1.5 py-1">
      <div className="flex items-center gap-0.5">
        <ActivityButton
          label="Explorer (Ctrl+B)"
          side="bottom"
          active={sidebarOpen && sidebarView === "explorer"}
          onClick={() => showSidebarView("explorer")}
        >
          <Files className="size-4.5" />
        </ActivityButton>
        <ActivityButton
          label="Search (Ctrl+Shift+F)"
          side="bottom"
          active={sidebarOpen && sidebarView === "search"}
          onClick={() => showSidebarView("search")}
        >
          <Search className="size-4.5" />
        </ActivityButton>
        <ActivityButton
          label="Extensions"
          side="bottom"
          active={sidebarOpen && sidebarView === "extensions"}
          onClick={() => showSidebarView("extensions")}
        >
          <Puzzle className="size-4.5" />
        </ActivityButton>
        <ActivityButton
          label="Terminal (Ctrl+J)"
          side="bottom"
          active={terminalOpen}
          onClick={toggleTerminal}
        >
          <TerminalSquare className="size-4.5" />
        </ActivityButton>
      </div>
      <ActivityButton
        label="Settings (Ctrl+,)"
        side="bottom"
        onClick={() => setSettingsOpen(true)}
      >
        <Settings className="size-4.5" />
      </ActivityButton>
    </div>
  );
}
