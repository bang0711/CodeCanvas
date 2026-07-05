import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceStore } from "@/stores/workspace";
import { useEditorStore } from "@/stores/editor";
import { createFile } from "@/lib/ipc";

export function NewFileDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rootPath = useWorkspaceStore((s) => s.rootPath);

  const submit = async () => {
    const trimmed = name.trim().replace(/\\/g, "/");
    if (!trimmed) return;
    if (!rootPath) {
      setError("Open a folder first.");
      return;
    }
    const fullPath = `${rootPath}/${trimmed}`;
    try {
      await createFile(fullPath);
    } catch (err) {
      setError(String(err));
      return;
    }
    const ws = useWorkspaceStore.getState();
    await ws.reloadDir(null);
    await ws.refreshIndex();
    useEditorStore.getState().openFile(fullPath, trimmed.split("/").pop() ?? trimmed);
    setName("");
    setError(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-[14px]!">
        <DialogHeader>
          <DialogTitle>New File</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          value={name}
          placeholder="src/example.ts"
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void submit();
          }}
          className="rounded-[12px]!"
        />
        {error && <p className="text-xs text-err">{error}</p>}
        <Button onClick={() => void submit()}>Create</Button>
      </DialogContent>
    </Dialog>
  );
}
