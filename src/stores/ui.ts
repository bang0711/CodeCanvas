import { create } from "zustand";

export type SidebarView = "explorer" | "search" | "extensions";

interface UiState {
  sidebarOpen: boolean;
  sidebarView: SidebarView;
  terminalOpen: boolean;
  paletteOpen: boolean;
  quickOpenOpen: boolean;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  folderPickerOpen: boolean;
  setFolderPickerOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  showSidebarView: (view: SidebarView) => void;
  toggleTerminal: () => void;
  setPaletteOpen: (open: boolean) => void;
  setQuickOpenOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  sidebarView: "explorer",
  terminalOpen: false,
  paletteOpen: false,
  quickOpenOpen: false,
  settingsOpen: false,
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  folderPickerOpen: false,
  setFolderPickerOpen: (folderPickerOpen) => set({ folderPickerOpen }),
  // clicking an activity icon always shows that view (never closes the sidebar
  // — that would make a double-click collapse it); use Ctrl+B to toggle
  showSidebarView: (view) => set({ sidebarOpen: true, sidebarView: view }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleTerminal: () => set((s) => ({ terminalOpen: !s.terminalOpen })),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  setQuickOpenOpen: (quickOpenOpen) => set({ quickOpenOpen }),
}));
