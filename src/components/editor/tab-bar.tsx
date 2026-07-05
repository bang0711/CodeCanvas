import {
  RiCloseLine as X,
  RiCloseCircleLine,
  RiArrowRightLine,
  RiCheckLine,
  RiFileCopyLine,
  RiFolderOpenLine,
  RiPuzzle2Line,
} from "@remixicon/react";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";
import { useSettingsStore } from "@/stores/settings";
import { FileIcon } from "@/components/shared/file-icon";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  closeAllTabs,
  closeOtherTabs,
  closeSavedTabs,
  closeTabsToRight,
  requestCloseTab,
} from "./editor-pane";

export function TabBar() {
  const tabs = useEditorStore((s) => s.tabs);
  const activePath = useEditorStore((s) => s.activePath);
  const dirty = useEditorStore((s) => s.dirty);
  const setActive = useEditorStore((s) => s.setActive);
  const wrapTabs = useSettingsStore((s) => s.appearance.wrapTabs);

  if (tabs.length === 0) return null;

  return (
    <div
      className={cn(
        "flex shrink-0",
        wrapTabs ? "flex-wrap" : "overflow-x-auto",
      )}
    >
      {tabs.map((tab, i) => {
        const isActive = tab.path === activePath;
        const isDirty = dirty.has(tab.path);
        const isLast = i === tabs.length - 1;

        return (
          <ContextMenu key={tab.path}>
            <ContextMenuTrigger asChild>
              <div
                className={cn(
                  "group flex cursor-pointer relative select-none hover:bg-panel-hover transition-all items-center gap-1.5 whitespace-nowrap px-3 py-2 text-xs",
                  isActive
                    ? "bg-panel-hover text-fg"
                    : "bg-tab-inactive text-fg-dim hover:text-fg",
                )}
                onClick={() => setActive(tab.path)}
                onMouseDown={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    void requestCloseTab(tab.path);
                  }
                }}
              >
                <hr
                  className={cn(
                    "h-0.5 w-full bg-fg absolute top-0 left-0 transition-all",
                    isActive ? "opacity-100" : "opacity-0",
                  )}
                />
                {tab.kind === "extension" ? (
                  <RiPuzzle2Line className="size-3.5 shrink-0 text-fg-dim" />
                ) : (
                  <FileIcon name={tab.name} className="size-3.5" />
                )}
                <span>{tab.name}</span>
                <button
                  className="ml-1 flex size-4 items-center justify-center rounded hover:bg-border-hi/50"
                  onClick={(e) => {
                    e.stopPropagation();
                    void requestCloseTab(tab.path);
                  }}
                  aria-label={`Close ${tab.name}`}
                >
                  {isDirty && (
                    <span className="inline-block size-1.5 rounded-full bg-accent group-hover:hidden" />
                  )}
                  <X
                    className={cn(
                      "size-3.5",
                      isDirty
                        ? "hidden group-hover:block"
                        : isActive
                          ? "opacity-60 hover:opacity-100"
                          : "opacity-0 group-hover:opacity-60 hover:opacity-100",
                    )}
                  />
                </button>
              </div>
            </ContextMenuTrigger>

            <ContextMenuContent>
              <ContextMenuItem onSelect={() => void requestCloseTab(tab.path)}>
                <X />
                Close
              </ContextMenuItem>

              <ContextMenuItem
                disabled={tabs.length < 2}
                onSelect={() => void closeOtherTabs(tab.path)}
              >
                <RiCloseCircleLine />
                Close Others
              </ContextMenuItem>
              <ContextMenuItem
                disabled={isLast}
                onSelect={() => void closeTabsToRight(tab.path)}
              >
                <RiArrowRightLine />
                Close to the Right
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => void closeSavedTabs()}>
                <RiCheckLine />
                Close Saved
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => void closeAllTabs()}>
                <X />
                Close All
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem
                onSelect={() => void navigator.clipboard.writeText(tab.path)}
              >
                <RiFileCopyLine />
                Copy Path
              </ContextMenuItem>
              <ContextMenuItem
                onSelect={() =>
                  void useWorkspaceStore.getState().revealInTree(tab.path)
                }
              >
                <RiFolderOpenLine />
                Reveal in Explorer
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        );
      })}
    </div>
  );
}
