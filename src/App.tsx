import { TooltipProvider } from "@/components/ui/tooltip";
import { Shell } from "@/components/shell";
import { CommandPalette } from "@/components/command-palette";
import { QuickOpen } from "@/components/quick-open";
import { SettingsDialog } from "@/components/settings-dialog";
import { FolderPicker } from "@/components/folder-picker";
import { useGlobalKeybindings } from "@/lib/keybindings";
import { restoreSession } from "@/lib/session";
import { startFsWatch } from "@/lib/fs-watch";
import { useEffect } from "react";

export default function App() {
  useGlobalKeybindings();
  useEffect(() => {
    void startFsWatch();
    void restoreSession();
  }, []);
  return (
    <TooltipProvider>
      <Shell />
      <CommandPalette />
      <QuickOpen />
      <SettingsDialog />
      <FolderPicker />
    </TooltipProvider>
  );
}
