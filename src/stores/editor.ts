import { create } from "zustand";

export interface Tab {
  path: string;
  name: string;
  /** "extension" tabs render the marketplace detail instead of an editor. */
  kind?: "file" | "extension";
}

interface EditorStoreState {
  tabs: Tab[];
  activePath: string | null;
  dirty: Set<string>;
  cursor: { line: number; col: number };
  /** one-shot line to jump to after the active file loads */
  pendingLine: number | null;
  openFile: (path: string, name: string) => void;
  openFileAt: (path: string, name: string, line: number) => void;
  openExtension: (id: string, name: string) => void;
  clearPendingLine: () => void;
  closeTab: (path: string) => void;
  setActive: (path: string) => void;
  setDirty: (path: string, isDirty: boolean) => void;
  setCursor: (line: number, col: number) => void;
}

export const useEditorStore = create<EditorStoreState>((set, get) => ({
  tabs: [],
  activePath: null,
  dirty: new Set(),
  cursor: { line: 1, col: 1 },
  pendingLine: null,

  openFile: (path, name) => {
    const { tabs } = get();
    if (!tabs.some((t) => t.path === path)) {
      set({ tabs: [...tabs, { path, name, kind: "file" }] });
    }
    set({ activePath: path });
  },

  // `id` is "ext:<namespace>.<name>"; renders the extension detail.
  // Reuses the single extension tab (VS Code preview behavior) rather than
  // opening a new one each time.
  openExtension: (id, name) => {
    const { tabs } = get();
    const idx = tabs.findIndex((t) => t.kind === "extension");
    if (idx === -1) {
      set({ tabs: [...tabs, { path: id, name, kind: "extension" }] });
    } else {
      const next = tabs.slice();
      next[idx] = { path: id, name, kind: "extension" };
      set({ tabs: next });
    }
    set({ activePath: id });
  },

  openFileAt: (path, name, line) => {
    set({ pendingLine: line });
    get().openFile(path, name);
  },

  clearPendingLine: () => set({ pendingLine: null }),

  closeTab: (path) => {
    const { tabs, activePath, dirty } = get();
    const idx = tabs.findIndex((t) => t.path === path);
    if (idx === -1) return;
    const nextTabs = tabs.filter((t) => t.path !== path);
    const nextDirty = new Set(dirty);
    nextDirty.delete(path);
    let nextActive = activePath;
    if (activePath === path) {
      nextActive = nextTabs[Math.min(idx, nextTabs.length - 1)]?.path ?? null;
    }
    set({ tabs: nextTabs, activePath: nextActive, dirty: nextDirty });
  },

  setActive: (path) => set({ activePath: path }),

  setDirty: (path, isDirty) => {
    const dirty = new Set(get().dirty);
    if (isDirty === dirty.has(path)) return;
    if (isDirty) dirty.add(path);
    else dirty.delete(path);
    set({ dirty });
  },

  setCursor: (line, col) => set({ cursor: { line, col } }),
}));
