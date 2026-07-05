import { useEffect, useState } from "react";
import { Group, Panel, Separator, usePanelRef } from "react-resizable-panels";
import { TitleBar } from "./title-bar";
import { ActivityBar } from "./activity-bar";
import { StatusBar } from "./status-bar";
import { FileTree } from "./explorer/file-tree";
import { SearchPanel } from "./search-panel";
import { ExtensionsPanel } from "./extensions-panel";
import { TabBar } from "./editor/tab-bar";
import { EditorPane } from "./editor/editor-pane";
import { ExtensionEditor } from "./editor/extension-editor";
import { TerminalPanel } from "./terminal/terminal-panel";
import { useUiStore } from "@/stores/ui";
import { useSettingsStore } from "@/stores/settings";
import { useExtensionsStore } from "@/stores/extensions";
import { useEditorStore } from "@/stores/editor";

const separatorH =
  "w-2 shrink-0 rounded-full transition-colors hover:bg-accent/40 data-[resizing]:bg-accent/60";
const separatorV =
  "h-2 shrink-0 rounded-full transition-colors hover:bg-accent/40 data-[resizing]:bg-accent/60";

export function Shell() {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const sidebarView = useUiStore((s) => s.sidebarView);
  const sidebarSide = useSettingsStore((s) => s.appearance.sidebarSide);
  const activeIsExtension = useEditorStore(
    (s) => s.activePath?.startsWith("ext:") ?? false,
  );
  const terminalOpen = useUiStore((s) => s.terminalOpen);
  const toggleTerminal = useUiStore((s) => s.toggleTerminal);
  const terminalPanelRef = usePanelRef();

  // don't spawn the PTY until the terminal is first opened — otherwise it
  // starts before a folder is chosen and lands in the wrong cwd
  const [terminalMounted, setTerminalMounted] = useState(false);

  useEffect(() => {
    if (terminalOpen) setTerminalMounted(true);
  }, [terminalOpen]);

  // load installed extensions on startup — the ext-runtime store subscribes and
  // applies the saved color/icon theme + registers grammars/snippets
  useEffect(() => {
    void useExtensionsStore.getState().refreshInstalled();
  }, []);

  // Terminal panel stays mounted (PTY survives); toggling collapses it to 0
  useEffect(() => {
    const panel = terminalPanelRef.current;
    if (!panel) return;
    if (terminalOpen) panel.expand();
    else panel.collapse();
  }, [terminalOpen, terminalPanelRef]);

  // ActivityBar now lives on top of the sidebar (merged, VS Code "top" mode)
  const sidebar = (
    <Panel id="sidebar" defaultSize="260px" minSize="180px" maxSize="480px">
      <aside className="island flex h-full flex-col">
        <ActivityBar />
        <div className="min-h-0 flex-1">
          {sidebarView === "explorer" ? (
            <FileTree />
          ) : sidebarView === "search" ? (
            <SearchPanel />
          ) : (
            <ExtensionsPanel />
          )}
        </div>
      </aside>
    </Panel>
  );

  return (
    <div className="flex h-full flex-col bg-canvas">
      <TitleBar />
      <div className="flex min-h-0 flex-1 gap-2 px-2">
        <Group orientation="horizontal" className="min-w-0 flex-1">
          {sidebarOpen && sidebarSide === "left" && (
            <>
              {sidebar}
              <Separator className={separatorH} />
            </>
          )}
          <Panel id="main" minSize="30%">
            <Group orientation="vertical" className="h-full">
              <Panel id="editor" minSize="20%">
                <div className="island flex h-full flex-col">
                  <TabBar />
                  <div className="relative flex min-h-0 flex-1 flex-col">
                    <EditorPane />
                    {activeIsExtension && (
                      <div className="absolute inset-0">
                        <ExtensionEditor />
                      </div>
                    )}
                  </div>
                </div>
              </Panel>
              {/* Panel stays mounted so the PTY survives; Ctrl+J collapses it
                  to 0 via the ref effect above. Conditionally rendering the
                  Panel fights the onResize→toggle sync and blanks the layout,
                  so keep it mounted. Only the separator is conditional —
                  otherwise its 8px would leave the editor shorter than the
                  sidebar when the terminal is closed. */}
              {terminalOpen && <Separator className={separatorV} />}

              <Panel
                id="terminal"
                panelRef={terminalPanelRef}
                collapsible
                defaultSize="260px"
                minSize="120px"
                onResize={(size) => {
                  const open = size.inPixels > 1;
                  if (open !== useUiStore.getState().terminalOpen)
                    toggleTerminal();
                }}
              >
                <div className="island h-full">
                  {terminalMounted && <TerminalPanel />}
                </div>
              </Panel>
            </Group>
          </Panel>
          {sidebarOpen && sidebarSide === "right" && (
            <>
              <Separator className={separatorH} />
              {sidebar}
            </>
          )}
        </Group>
      </div>
      <StatusBar />
    </div>
  );
}
