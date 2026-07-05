import { listen } from "@tauri-apps/api/event";
import { useWorkspaceStore } from "@/stores/workspace";
import { useEditorStore } from "@/stores/editor";
import { reloadFromDisk } from "@/components/editor/editor-pane";
import { norm, parentOf } from "@/lib/path";

let started = false;
const pending = new Set<string>();
let timer: number | undefined;

// External file/folder changes come from the Rust notify watcher as "fs-change"
// events carrying the changed path's parent dir. Debounce, then reload only the
// dirs the tree has actually loaded.
export async function startFsWatch() {
  if (started) return;
  started = true;
  await listen<string>("fs-change", (e) => {
    pending.add(e.payload);
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, 150);
  });
}

function flush() {
  const ws = useWorkspaceStore.getState();
  const dirs = [...pending];
  pending.clear();
  if (!ws.rootPath) return;
  for (const d of dirs) {
    if (d === ws.rootPath || ws.children[d] !== undefined) {
      void ws.reloadDir(d === ws.rootPath ? null : d);
    }
  }
  void ws.refreshIndex();

  // reflect external edits in open documents (payloads are the changed dirs)
  const changed = new Set(dirs.map(norm));
  for (const t of useEditorStore.getState().tabs) {
    if (t.kind === "extension") continue;
    if (changed.has(parentOf(t.path))) void reloadFromDisk(t.path);
  }
}
