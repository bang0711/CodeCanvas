import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  createDir,
  createFile,
  renamePath,
  type DirEntry,
} from "@/lib/ipc";
import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";

export type FileOp = {
  mode: "newFile" | "newFolder" | "rename";
  target: DirEntry;
} | null;

export const parentOf = (p: string) => p.replace(/[\\/][^\\/]+$/, "");

export async function refreshDir(dirPath: string) {
  const ws = useWorkspaceStore.getState();
  await ws.reloadDir(dirPath === ws.rootPath ? null : dirPath);
  await ws.refreshIndex();
}

export function FileOpDialog({ op, onClose }: { op: FileOp; onClose: () => void }) {
  const [value, setValue] = useState(
    op?.mode === "rename" ? op.target.name : "",
  );
  const [error, setError] = useState<string | null>(null);
  if (!op) return null;

  const titles = {
    newFile: "New File",
    newFolder: "New Folder",
    rename: `Rename ${op.target.name}`,
  };

  const submit = async () => {
    const v = value.trim().replace(/\\/g, "/");
    if (!v) return;
    const ws = useWorkspaceStore.getState();
    try {
      if (op.mode === "newFile") {
        const path = `${op.target.path}/${v}`;
        await createFile(path);
        await refreshDir(op.target.path);
        if (
          op.target.path !== ws.rootPath &&
          !ws.expanded.has(op.target.path)
        ) {
          await ws.toggleDir(op.target.path);
        }
        useEditorStore.getState().openFile(path, v.split("/").pop() ?? v);
      } else if (op.mode === "newFolder") {
        await createDir(`${op.target.path}/${v}`);
        await refreshDir(op.target.path);
        if (
          op.target.path !== ws.rootPath &&
          !ws.expanded.has(op.target.path)
        ) {
          await ws.toggleDir(op.target.path);
        }
      } else {
        const parent = parentOf(op.target.path);
        await renamePath(op.target.path, `${parent}/${v}`);
        useEditorStore.getState().closeTab(op.target.path);
        await refreshDir(parent);
      }
    } catch (err) {
      setError(String(err));
      return;
    }
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-[14px]!">
        <DialogHeader>
          <DialogTitle>{titles[op.mode]}</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          value={value}
          placeholder={op.mode === "rename" ? op.target.name : "name"}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void submit();
          }}
          className="rounded-[12px]!"
        />
        {error && <p className="text-xs text-err">{error}</p>}
        <Button onClick={() => void submit()}>
          {op.mode === "rename" ? "Rename" : "Create"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
