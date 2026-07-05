import { useEffect, useState } from "react";
import {
  RiContractUpDownLine as ChevronsDownUp,
  RiFileAddLine as FilePlus2,
  RiFolderOpenLine as FolderOpen,
  RiFolderAddLine as FolderPlus,
  RiRefreshLine as RefreshCw,
  RiClipboardLine,
} from "@remixicon/react";
import { type DirEntry } from "@/lib/ipc";
import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { TreeNode } from "./tree-node";
import { FileOpDialog, type FileOp } from "./file-op-dialog";
import { HeaderButton } from "./header-button";

export function FileTree() {
  const rootPath = useWorkspaceStore((s) => s.rootPath);
  const rootName = useWorkspaceStore((s) => s.rootName);
  const rootEntries = useWorkspaceStore((s) => s.rootEntries);
  const openFolder = useWorkspaceStore((s) => s.openFolder);
  const revealInTree = useWorkspaceStore((s) => s.revealInTree);
  const clipboard = useWorkspaceStore((s) => s.clipboard);
  const activePath = useEditorStore((s) => s.activePath);
  const [op, setOp] = useState<FileOp>(null);

  // reveal + scroll to the active file when the selected tab changes
  useEffect(() => {
    if (activePath) void revealInTree(activePath);
  }, [activePath, revealInTree]);

  if (!rootPath) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-xs text-fg-dim">You have not yet opened a folder.</p>
        <Button size="sm" onClick={() => void openFolder()}>
          Open Folder
        </Button>
      </div>
    );
  }

  const rootEntry: DirEntry = { path: rootPath, name: rootName, isDir: true };

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-0.5 px-2 pb-1 pt-2">
        <span className="mr-auto truncate pl-2 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
          {rootName}
        </span>
        <HeaderButton
          title="New File"
          onClick={() => setOp({ mode: "newFile", target: rootEntry })}
        >
          <FilePlus2 className="size-4" />
        </HeaderButton>
        <HeaderButton
          title="New Folder"
          onClick={() => setOp({ mode: "newFolder", target: rootEntry })}
        >
          <FolderPlus className="size-4" />
        </HeaderButton>
        <HeaderButton
          title="Refresh"
          onClick={() => {
            void useWorkspaceStore.getState().reloadDir(null);
            void useWorkspaceStore.getState().refreshIndex();
          }}
        >
          <RefreshCw className="size-4" />
        </HeaderButton>
        <HeaderButton
          title="Collapse All"
          onClick={() => useWorkspaceStore.getState().collapseAll()}
        >
          <ChevronsDownUp className="size-4" />
        </HeaderButton>
        <HeaderButton title="Open Folder" onClick={() => void openFolder()}>
          <FolderOpen className="size-4" />
        </HeaderButton>
      </div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          {/* fills leftover space so right-click below the last file still hits this menu */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-2">
            {rootEntries.map((entry) => (
              <TreeNode key={entry.path} entry={entry} depth={0} onOp={setOp} />
            ))}
            <div className="flex-1" />
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem
            onSelect={() => setOp({ mode: "newFile", target: rootEntry })}
          >
            <FilePlus2 />
            New File…
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => setOp({ mode: "newFolder", target: rootEntry })}
          >
            <FolderPlus />
            New Folder…
          </ContextMenuItem>
          <ContextMenuItem
            disabled={!clipboard}
            onSelect={() =>
              void useWorkspaceStore.getState().pasteInto(rootPath)
            }
          >
            <RiClipboardLine />
            Paste
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem
            onSelect={() => useWorkspaceStore.getState().collapseAll()}
          >
            <ChevronsDownUp />
            Collapse All
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => {
              void useWorkspaceStore.getState().reloadDir(null);
              void useWorkspaceStore.getState().refreshIndex();
            }}
          >
            <RefreshCw />
            Refresh
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <FileOpDialog
        key={op ? `${op.mode}:${op.target.path}` : "none"}
        op={op}
        onClose={() => setOp(null)}
      />
    </div>
  );
}
