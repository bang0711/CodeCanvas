import { create } from "zustand";
import {
  copyPath,
  listFilesRecursive,
  readDir as readDirRaw,
  renamePath,
  watchFolder,
  type DirEntry,
} from "@/lib/ipc";
import { useUiStore } from "@/stores/ui";

export interface Clipboard {
  path: string;
  name: string;
  isDir: boolean;
  mode: "copy" | "cut";
}

/** "file.ts" -> "file copy.ts"; "folder" -> "folder copy" */
function addCopySuffix(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot > 0) return `${name.slice(0, dot)} copy${name.slice(dot)}`;
  return `${name} copy`;
}

/** Normalize to forward slashes so paths from readDir (native, backslash on
 *  Windows) match paths built elsewhere as `${root}/${rel}`. Windows fs APIs
 *  accept `/` too, so normalized paths stay valid for Rust commands. */
const norm = (p: string) => p.replace(/\\/g, "/");

async function readDir(path: string): Promise<DirEntry[]> {
  const entries = await readDirRaw(path);
  return entries.map((e) => ({ ...e, path: norm(e.path) }));
}

interface WorkspaceState {
  rootPath: string | null;
  rootName: string;
  rootEntries: DirEntry[];
  /** dir path -> loaded children (lazy) */
  children: Record<string, DirEntry[]>;
  expanded: Set<string>;
  /** file the tree should scroll to / highlight (bumped on reveal) */
  revealPath: string | null;
  /** root-relative forward-slash paths for quick open */
  fileIndex: string[];
  clipboard: Clipboard | null;
  setClipboard: (c: Clipboard | null) => void;
  pasteInto: (destDir: string) => Promise<void>;
  openFolder: () => Promise<void>;
  loadFolder: (path: string) => Promise<void>;
  toggleDir: (path: string) => Promise<void>;
  refreshIndex: () => Promise<void>;
  reloadDir: (path: string | null) => Promise<void>;
  collapseAll: () => void;
  revealInTree: (filePath: string) => Promise<void>;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  rootPath: null,
  rootName: "",
  rootEntries: [],
  children: {},
  expanded: new Set(),
  revealPath: null,
  fileIndex: [],
  clipboard: null,
  setClipboard: (clipboard) => set({ clipboard }),

  pasteInto: async (destDir) => {
    const clip = get().clipboard;
    if (!clip) return;
    const norm = (p: string) => p.replace(/\\/g, "/");
    const dir = norm(destDir);
    let target = `${dir}/${clip.name}`;
    try {
      if (clip.mode === "copy") {
        try {
          await copyPath(clip.path, target);
        } catch {
          // name collision (e.g. paste into same folder) → append " copy"
          target = `${dir}/${addCopySuffix(clip.name)}`;
          await copyPath(clip.path, target);
        }
      } else {
        await renamePath(clip.path, target);
        set({ clipboard: null }); // cut consumed
      }
    } catch (e) {
      // surface via console; tree just won't change
      console.error("paste failed:", e);
      return;
    }
    // refresh destination (and source parent for a move)
    await get().reloadDir(dir === get().rootPath ? null : dir);
    if (clip.mode === "cut") {
      const srcParent = norm(clip.path).replace(/\/[^/]+$/, "");
      await get().reloadDir(srcParent === get().rootPath ? null : srcParent);
    }
    await get().refreshIndex();
  },

  // opens the in-app folder picker (not the OS dialog)
  openFolder: async () => {
    useUiStore.getState().setFolderPickerOpen(true);
  },

  loadFolder: async (path) => {
    const root = norm(path);
    const entries = await readDir(root);
    set({
      rootPath: root,
      rootName: root.split("/").filter(Boolean).pop() ?? root,
      rootEntries: entries,
      children: {},
      expanded: new Set(),
      revealPath: null,
    });
    localStorage.setItem("codecanvas.lastFolder", root);
    void watchFolder(root); // live-reflect external file/folder changes
    await get().refreshIndex();
  },

  toggleDir: async (path) => {
    const { expanded, children } = get();
    const next = new Set(expanded);
    if (next.has(path)) {
      next.delete(path);
      set({ expanded: next });
      return;
    }
    next.add(path);
    if (!children[path]) {
      const entries = await readDir(path);
      set({ children: { ...get().children, [path]: entries }, expanded: next });
    } else {
      set({ expanded: next });
    }
  },

  refreshIndex: async () => {
    const { rootPath } = get();
    if (!rootPath) return;
    set({ fileIndex: await listFilesRecursive(rootPath) });
  },

  collapseAll: () => set({ expanded: new Set() }),

  reloadDir: async (path) => {
    const { rootPath } = get();
    if (!rootPath) return;
    if (path === null || path === rootPath) {
      set({ rootEntries: await readDir(rootPath) });
    } else {
      set({ children: { ...get().children, [path]: await readDir(path) } });
    }
  },

  // Expand every ancestor folder (lazy-loading as needed) and flag the file so
  // the tree scrolls it into view — VS Code "reveal active file in explorer".
  revealInTree: async (filePath) => {
    const { rootPath } = get();
    if (!rootPath) return;
    const file = norm(filePath);
    if (!file.startsWith(rootPath + "/")) return;
    const rel = file.slice(rootPath.length + 1);
    const segments = rel.split("/");
    segments.pop(); // drop filename → keep only ancestor dirs

    const expanded = new Set(get().expanded);
    const children = { ...get().children };
    let dirEntries = get().rootEntries;
    let dirPath = rootPath;

    for (const seg of segments) {
      const entry = dirEntries.find((e) => e.isDir && e.name === seg);
      if (!entry) break;
      expanded.add(entry.path);
      if (!children[entry.path]) {
        children[entry.path] = await readDir(entry.path);
      }
      dirEntries = children[entry.path];
      dirPath = entry.path;
    }
    void dirPath;
    set({ expanded, children, revealPath: file });
  },
}));
