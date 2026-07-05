import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Settings {
  editor: {
    fontSize: number;
    tabSize: number;
    wordWrap: boolean;
    lineNumbers: boolean;
    smoothCaret: boolean;
    smoothTyping: boolean;
    minimap: boolean;
    autoSave: boolean;
    autoSaveDelay: number; // ms of idle before auto-saving
    formatOnSave: boolean;
    formatter: "prettier" | "none";
  };
  terminal: {
    fontSize: number;
    cursorBlink: boolean;
  };
  appearance: {
    sidebarSide: "left" | "right";
    wrapTabs: boolean;
    theme: string; // "islands" (built-in) or an installed extension theme id
    iconTheme: string; // "material" (built-in) or an installed icon theme id
  };
}

export const defaultSettings: Settings = {
  editor: {
    fontSize: 13,
    tabSize: 2,
    wordWrap: false,
    lineNumbers: true,
    smoothCaret: true,
    smoothTyping: true,
    minimap: false,
    autoSave: false,
    autoSaveDelay: 1000,
    formatOnSave: false,
    formatter: "prettier",
  },
  terminal: {
    fontSize: 13,
    cursorBlink: true,
  },
  appearance: {
    sidebarSide: "left",
    wrapTabs: false,
    theme: "islands",
    iconTheme: "material",
  },
};

interface SettingsState extends Settings {
  setEditor: <K extends keyof Settings["editor"]>(key: K, value: Settings["editor"][K]) => void;
  setTerminal: <K extends keyof Settings["terminal"]>(
    key: K,
    value: Settings["terminal"][K],
  ) => void;
  setAppearance: <K extends keyof Settings["appearance"]>(
    key: K,
    value: Settings["appearance"][K],
  ) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      setEditor: (key, value) => set((s) => ({ editor: { ...s.editor, [key]: value } })),
      setTerminal: (key, value) => set((s) => ({ terminal: { ...s.terminal, [key]: value } })),
      setAppearance: (key, value) =>
        set((s) => ({ appearance: { ...s.appearance, [key]: value } })),
      reset: () => set(defaultSettings),
    }),
    {
      name: "codecanvas.settings",
      // deep-merge stored state onto defaults so newly-added keys (e.g.
      // smoothTyping) are not left undefined by older persisted state
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Settings>;
        return {
          ...current,
          editor: { ...current.editor, ...p.editor },
          terminal: { ...current.terminal, ...p.terminal },
          appearance: { ...current.appearance, ...p.appearance },
        };
      },
    },
  ),
);
