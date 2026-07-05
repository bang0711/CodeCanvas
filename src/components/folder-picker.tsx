import { useEffect, useMemo, useState } from "react";
import {
  RiCornerUpLeftLine as CornerUpLeft,
  RiFolder3Line as Folder,
  RiHardDrive2Line as HardDrive,
  RiHome4Line as Home,
  RiLoader4Line as Loader2,
  RiSearchLine as Search,
} from "@remixicon/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionTooltip } from "@/components/shared/action-tooltip";
import { FileIcon } from "@/components/shared/file-icon";
import { homeDir, listDrives, readDir, type DirEntry } from "@/lib/ipc";
import { norm, parentOf } from "@/lib/path";
import { useEditorStore } from "@/stores/editor";
import { useUiStore } from "@/stores/ui";
import { useWorkspaceStore } from "@/stores/workspace";

export function FolderPicker() {
  const open = useUiStore((s) => s.folderPickerOpen);
  const setOpen = useUiStore((s) => s.setFolderPickerOpen);
  const loadFolder = useWorkspaceStore((s) => s.loadFolder);
  const rootPath = useWorkspaceStore((s) => s.rootPath);
  const openFile = useEditorStore((s) => s.openFile);

  const [cur, setCur] = useState<string>("");
  const [entries, setEntries] = useState<DirEntry[]>([]);
  const [drives, setDrives] = useState<string[]>([]);
  const [home, setHome] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [pending, setPending] = useState(false);

  const navigate = async (path: string) => {
    setError(null);
    setFilter("");
    setPending(true);
    try {
      const list = await readDir(path);
      setCur(norm(path));
      setEntries(list);
    } catch (e) {
      setError(String(e));
    } finally {
      setPending(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void listDrives().then(setDrives);
    void (async () => {
      const h = await homeDir();
      setHome(norm(h));
      await navigate(rootPath ?? h);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.name.toLowerCase().includes(q));
  }, [entries, filter]);

  const openAsRoot = async () => {
    if (!cur) return;
    await loadFolder(cur);
    setOpen(false);
  };

  const openFileEntry = (e: DirEntry) => {
    openFile(norm(e.path), e.name);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl gap-3 rounded-widget!">
        <DialogHeader>
          <DialogTitle>Open Folder or File</DialogTitle>
          <DialogDescription>
            Navigate into a folder to open it as the workspace root, or open a
            file directly.
          </DialogDescription>
        </DialogHeader>

        {/* toolbar: home, up, drives, current path */}
        <div className="flex items-center gap-1.5">
          <ActionTooltip label="Home">
            <Button
              variant="outline"
              size="icon"
              className="size-9 shrink-0"
              disabled={pending}
              onClick={() => void navigate(home)}
              aria-label="Home"
            >
              <Home className="size-4" />
            </Button>
          </ActionTooltip>

          <ActionTooltip label="Up one level">
            <Button
              variant="outline"
              size="icon"
              className="size-9 shrink-0"
              disabled={pending || !cur}
              onClick={() => void navigate(parentOf(cur))}
              aria-label="Up one level"
            >
              <CornerUpLeft className="size-4" />
            </Button>
          </ActionTooltip>
          {drives.map((d) => {
            const dn = norm(d).replace(/\/+$/, "");
            const active = cur.toUpperCase().startsWith(dn.toUpperCase());
            return (
              <ActionTooltip key={d} label={dn}>
                <Button
                  variant={active ? "secondary" : "outline"}
                  size="icon"
                  className="size-9 shrink-0"
                  disabled={pending}
                  onClick={() => void navigate(d)}
                  aria-label={dn}
                >
                  <HardDrive className="size-4" />
                </Button>
              </ActionTooltip>
            );
          })}
          <Input
            readOnly
            value={cur}
            className="h-9 rounded-input! font-mono text-xs"
          />
        </div>

        {/* filter */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-dim" />
          <Input
            value={filter}
            placeholder="Filter this folder…"
            onChange={(e) => setFilter(e.target.value)}
            className="h-8 rounded-input! pl-8 text-xs"
          />
        </div>

        {/* listing */}
        <div className="h-72 overflow-y-auto rounded-md border border-border-lo p-1">
          {pending ? (
            <div className="flex h-full items-center justify-center text-fg-dim">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : error ? (
            <p className="p-4 text-xs text-err">{error}</p>
          ) : shown.length === 0 ? (
            <p className="p-4 text-xs text-fg-dim">
              {filter ? "No match." : "Empty folder."}
            </p>
          ) : (
            shown.map((e) =>
              e.isDir ? (
                <button
                  key={e.path}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-fg hover:bg-panel-hover"
                  onClick={() => void navigate(e.path)}
                >
                  <Folder className="size-4 shrink-0 text-accent/80" />
                  <span className="truncate">{e.name}</span>
                </button>
              ) : (
                <button
                  key={e.path}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-fg/90 hover:bg-panel-hover"
                  onClick={() => openFileEntry(e)}
                >
                  <FileIcon name={e.name} className="size-4" />
                  <span className="truncate">{e.name}</span>
                </button>
              ),
            )
          )}
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <p className="truncate text-xs text-fg-dim">
            Click a folder to enter it, then Open Folder.
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => void openAsRoot()}
              disabled={!cur || pending}
            >
              Open Folder
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
