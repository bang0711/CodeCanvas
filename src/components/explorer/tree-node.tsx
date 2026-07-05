import { useEffect, useRef } from "react";
import {
  RiArrowDownSLine as ChevronDown,
  RiArrowRightSLine as ChevronRight,
  RiFileAddLine,
  RiFolderAddLine,
  RiScissorsCutLine,
  RiFileCopyLine,
  RiClipboardLine,
  RiEditLine,
  RiDeleteBinLine,
} from "@remixicon/react";
import { confirm } from "@tauri-apps/plugin-dialog";
import { cn } from "@/lib/utils";
import { deletePath, type DirEntry } from "@/lib/ipc";
import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";
import { FileIcon } from "@/components/shared/file-icon";
import { FolderIcon } from "@/components/shared/folder-icon";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { type FileOp, parentOf, refreshDir } from "./file-op-dialog";

async function deleteEntry(entry: DirEntry) {
  const ok = await confirm(`Delete "${entry.name}"? This cannot be undone.`, {
    title: "Delete",
    kind: "warning",
  });
  if (!ok) return;
  await deletePath(entry.path);
  useEditorStore.getState().closeTab(entry.path);
  await refreshDir(parentOf(entry.path));
}

export function TreeNode({
  entry,
  depth,
  onOp,
}: {
  entry: DirEntry;
  depth: number;
  onOp: (op: FileOp) => void;
}) {
  const expanded = useWorkspaceStore((s) => s.expanded.has(entry.path));
  const children = useWorkspaceStore((s) => s.children[entry.path]);
  const toggleDir = useWorkspaceStore((s) => s.toggleDir);
  const revealPath = useWorkspaceStore((s) => s.revealPath);
  const clipboard = useWorkspaceStore((s) => s.clipboard);
  const ws = useWorkspaceStore.getState();
  const openFile = useEditorStore((s) => s.openFile);
  const isActive = useEditorStore((s) => s.activePath === entry.path);
  const rowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!entry.isDir && revealPath === entry.path) {
      rowRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [revealPath, entry.isDir, entry.path]);

  const row = entry.isDir ? (
    <button
      className="flex w-full select-none items-center gap-1 rounded-[6px] py-[3px] pr-2 text-left text-[13px] text-fg hover:bg-panel-hover"
      style={{ paddingLeft: `${depth * 12 + 10}px` }}
      onClick={() => void toggleDir(entry.path)}
    >
      {expanded ? (
        <ChevronDown className="size-3.5 shrink-0 text-fg-dim" />
      ) : (
        <ChevronRight className="size-3.5 shrink-0 text-fg-dim" />
      )}
      <FolderIcon open={expanded} name={entry.name} className="size-4" />
      <span className="truncate font-mono">{entry.name}</span>
    </button>
  ) : (
    <button
      ref={rowRef}
      className={cn(
        "flex w-full select-none items-center gap-1.5 rounded-[6px] py-[3px] pr-2 text-left text-[13px] hover:bg-panel-hover",
        isActive ? "bg-panel-hover text-fg" : "text-fg/90",
      )}
      style={{ paddingLeft: `${depth * 12 + 27}px` }}
      onClick={() => openFile(entry.path, entry.name)}
    >
      <FileIcon name={entry.name} className="size-3.5" />
      <span className="truncate font-mono">{entry.name}</span>
    </button>
  );

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{row}</ContextMenuTrigger>
        <ContextMenuContent>
          {entry.isDir && (
            <>
              <ContextMenuItem
                onSelect={() => onOp({ mode: "newFile", target: entry })}
              >
                <RiFileAddLine />
                New File…
              </ContextMenuItem>
              <ContextMenuItem
                onSelect={() => onOp({ mode: "newFolder", target: entry })}
              >
                <RiFolderAddLine />
                New Folder…
              </ContextMenuItem>
              <ContextMenuSeparator />
            </>
          )}
          <ContextMenuItem
            onSelect={() =>
              ws.setClipboard({
                path: entry.path,
                name: entry.name,
                isDir: entry.isDir,
                mode: "cut",
              })
            }
          >
            <RiScissorsCutLine />
            Cut
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() =>
              ws.setClipboard({
                path: entry.path,
                name: entry.name,
                isDir: entry.isDir,
                mode: "copy",
              })
            }
          >
            <RiFileCopyLine />
            Copy
          </ContextMenuItem>
          <ContextMenuItem
            disabled={!clipboard}
            onSelect={() =>
              void ws.pasteInto(entry.isDir ? entry.path : parentOf(entry.path))
            }
          >
            <RiClipboardLine />
            Paste
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem
            onSelect={() => onOp({ mode: "rename", target: entry })}
          >
            <RiEditLine />
            Rename…
          </ContextMenuItem>
          <ContextMenuItem
            variant="destructive"
            onSelect={() => void deleteEntry(entry)}
          >
            <RiDeleteBinLine />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      {entry.isDir &&
        expanded &&
        children?.map((child) => (
          <TreeNode
            key={child.path}
            entry={child}
            depth={depth + 1}
            onOp={onOp}
          />
        ))}
    </>
  );
}
