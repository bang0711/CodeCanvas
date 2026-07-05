import { invoke, Channel } from "@tauri-apps/api/core";

export interface DirEntry {
  name: string;
  path: string;
  isDir: boolean;
}

export const readDir = (path: string) => invoke<DirEntry[]>("read_dir", { path });

export const readFile = (path: string) => invoke<string>("read_file", { path });

export const writeFile = (path: string, contents: string) =>
  invoke<void>("write_file", { path, contents });

export const createFile = (path: string) => invoke<void>("create_file", { path });

export const listFilesRecursive = (root: string) =>
  invoke<string[]>("list_files_recursive", { root });

export const watchFolder = (path: string) => invoke<void>("watch_folder", { path });

export const homeDir = () => invoke<string>("home_dir");

export const listDrives = () => invoke<string[]>("list_drives");

export const renamePath = (from: string, to: string) =>
  invoke<void>("rename_path", { from, to });

export const deletePath = (path: string) => invoke<void>("delete_path", { path });

export const createDir = (path: string) => invoke<void>("create_dir", { path });

export const copyPath = (from: string, to: string) =>
  invoke<void>("copy_path", { from, to });

export interface SearchMatch {
  path: string;
  line: number;
  text: string;
}

export const searchInFiles = (root: string, query: string) =>
  invoke<SearchMatch[]>("search_in_files", { root, query });

/** Spawns a shell in a real PTY. `onData` receives raw output bytes; an empty
 *  chunk signals process exit. Returns the session id. */
export const ptySpawn = (
  cwd: string | null,
  cols: number,
  rows: number,
  onData: (data: Uint8Array) => void,
) => {
  const channel = new Channel<ArrayBuffer>();
  channel.onmessage = (buf) => onData(new Uint8Array(buf));
  return invoke<number>("pty_spawn", { cwd, cols, rows, onData: channel });
};

export const ptyWrite = (id: number, data: string) => invoke<void>("pty_write", { id, data });

export const ptyResize = (id: number, cols: number, rows: number) =>
  invoke<void>("pty_resize", { id, cols, rows });

export const ptyKill = (id: number) => invoke<void>("pty_kill", { id });

// --- Extension marketplace (Open VSX) ---

/** Raw package.json + on-disk location of an installed extension. */
export interface InstalledExtRaw {
  id: string;
  dir: string;
  manifest: string;
}

export const extSearch = (query: string, size = 40) =>
  invoke<string>("ext_search", { query, size });

export const extGet = (namespace: string, name: string) =>
  invoke<string>("ext_get", { namespace, name });

export const extFetch = (url: string) => invoke<string>("ext_fetch", { url });

export const extInstall = (namespace: string, name: string, downloadUrl: string) =>
  invoke<string>("ext_install", { namespace, name, downloadUrl });

export const extUninstall = (id: string) => invoke<void>("ext_uninstall", { id });

export const extListInstalled = () => invoke<InstalledExtRaw[]>("ext_list_installed");

/** Read any file as base64 (icon-theme .woff fonts -> data: URL). */
export const readFileBase64 = (path: string) =>
  invoke<string>("read_file_base64", { path });
