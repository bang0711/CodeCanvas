import { useState } from "react";
import {
  RiFileAddLine as FilePlus2,
  RiFolderOpenLine as FolderOpen,
  RiLayoutBottomLine as PanelBottom,
  RiLayoutLeftLine as PanelLeft,
  RiSaveLine as Save,
  RiSettings3Line as SettingsIcon,
  RiCloseLine as XSquare,
} from "@remixicon/react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { useUiStore } from "@/stores/ui";
import { useWorkspaceStore } from "@/stores/workspace";
import { useEditorStore } from "@/stores/editor";
import {
  saveActiveFile,
  requestCloseTab,
} from "@/components/editor/editor-pane";
import { NewFileDialog } from "@/components/new-file-dialog";

export function CommandPalette() {
  const open = useUiStore((s) => s.paletteOpen);
  const setOpen = useUiStore((s) => s.setPaletteOpen);
  const [newFileOpen, setNewFileOpen] = useState(false);

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  const commands = [
    {
      id: "open-folder",
      label: "File: Open Folder…",
      icon: FolderOpen,
      shortcut: "",
      action: run(() => void useWorkspaceStore.getState().openFolder()),
    },
    {
      id: "new-file",
      label: "File: New File…",
      icon: FilePlus2,
      shortcut: "",
      action: run(() => setNewFileOpen(true)),
    },
    {
      id: "save",
      label: "File: Save",
      icon: Save,
      shortcut: "Ctrl+S",
      action: run(() => void saveActiveFile()),
    },
    {
      id: "close-editor",
      label: "File: Close Editor",
      icon: XSquare,
      shortcut: "Ctrl+W",
      action: run(() => {
        const { activePath } = useEditorStore.getState();
        if (activePath) void requestCloseTab(activePath);
      }),
    },
    {
      id: "open-settings",
      label: "Preferences: Open Settings",
      icon: SettingsIcon,
      shortcut: "Ctrl+,",
      action: run(() => useUiStore.getState().setSettingsOpen(true)),
    },
    {
      id: "toggle-sidebar",
      label: "View: Toggle Sidebar",
      icon: PanelLeft,
      shortcut: "Ctrl+B",
      action: run(() => useUiStore.getState().toggleSidebar()),
    },
    {
      id: "toggle-terminal",
      label: "View: Toggle Terminal",
      icon: PanelBottom,
      shortcut: "Ctrl+J",
      action: run(() => useUiStore.getState().toggleTerminal()),
    },
  ];

  return (
    <>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        className="rounded-[14px]! max-w-4xl"
      >
        <Command>
          <CommandInput placeholder="Type a command…" />
          <CommandList>
            <CommandEmpty>No matching commands.</CommandEmpty>
            <CommandGroup>
              {commands.map(({ id, label, icon: Icon, shortcut, action }) => (
                <CommandItem key={id} onSelect={action}>
                  <Icon className="text-fg-dim" />
                  <span>{label}</span>
                  {shortcut && <CommandShortcut>{shortcut}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
      <NewFileDialog open={newFileOpen} onOpenChange={setNewFileOpen} />
    </>
  );
}
