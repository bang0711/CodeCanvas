import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";

const TABS_KEY = "codecanvas.tabs";
const FOLDER_KEY = "codecanvas.lastFolder";

let restored = false;

/** Reopen last folder + tabs. Called once from App mount. */
export async function restoreSession() {
  if (restored) return;
  restored = true;
  const folder = localStorage.getItem(FOLDER_KEY);
  if (!folder) return;
  try {
    await useWorkspaceStore.getState().loadFolder(folder);
  } catch {
    localStorage.removeItem(FOLDER_KEY);
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(TABS_KEY) ?? "null") as {
      tabs: { path: string; name: string }[];
      activePath: string | null;
    } | null;
    if (!saved?.tabs) return;
    const { openFile, setActive } = useEditorStore.getState();
    for (const t of saved.tabs) openFile(t.path, t.name);
    if (saved.activePath) setActive(saved.activePath);
  } catch {
    // corrupt saved state — start clean
    localStorage.removeItem(TABS_KEY);
  }
}

useEditorStore.subscribe((s) => {
  localStorage.setItem(TABS_KEY, JSON.stringify({ tabs: s.tabs, activePath: s.activePath }));
});
