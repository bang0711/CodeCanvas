import { useEffect } from "react";
import { useEditorStore } from "@/stores/editor";
import { useUiStore } from "@/stores/ui";
import { saveActiveFile, requestCloseTab } from "@/components/editor/editor-pane";

/** Global shortcuts. Capture phase + preventDefault, otherwise WebView2 runs
 *  its own Ctrl+P (print) / Ctrl+S (save page) handlers. */
export function useGlobalKeybindings() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ctrl on Windows/Linux, Cmd on macOS
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const ui = useUiStore.getState();

      if (e.shiftKey && e.code === "KeyP") {
        e.preventDefault();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (e.shiftKey && e.code === "KeyF") {
        e.preventDefault();
        ui.showSidebarView("search");
        return;
      }
      if (e.shiftKey) return;

      switch (e.code) {
        case "KeyP":
          e.preventDefault();
          ui.setQuickOpenOpen(!ui.quickOpenOpen);
          break;
        case "KeyS":
          e.preventDefault();
          void saveActiveFile();
          break;
        case "KeyB":
          e.preventDefault();
          ui.toggleSidebar();
          break;
        case "KeyW": {
          e.preventDefault();
          const { activePath } = useEditorStore.getState();
          if (activePath) void requestCloseTab(activePath);
          break;
        }
        case "KeyJ":
          e.preventDefault();
          ui.toggleTerminal();
          break;
        case "Comma":
          e.preventDefault();
          ui.setSettingsOpen(!ui.settingsOpen);
          break;
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, []);
}
