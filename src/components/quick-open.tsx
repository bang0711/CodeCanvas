import { useMemo, useState } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { FileIcon } from "@/components/shared/file-icon";
import { useUiStore } from "@/stores/ui";
import { useWorkspaceStore } from "@/stores/workspace";
import { useEditorStore } from "@/stores/editor";

/** Subsequence match: every query char appears in order. */
function fuzzyMatch(target: string, query: string): boolean {
  let i = 0;
  for (const ch of target) {
    if (ch === query[i]) i++;
    if (i === query.length) return true;
  }
  return i === query.length;
}

export function QuickOpen() {
  const open = useUiStore((s) => s.quickOpenOpen);
  const setOpen = useUiStore((s) => s.setQuickOpenOpen);
  const rootPath = useWorkspaceStore((s) => s.rootPath);
  const fileIndex = useWorkspaceStore((s) => s.fileIndex);
  const openFile = useEditorStore((s) => s.openFile);
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? fileIndex.filter((f) => fuzzyMatch(f.toLowerCase(), q))
      : fileIndex;
    return matched.slice(0, 100);
  }, [fileIndex, query]);

  const select = (rel: string) => {
    if (!rootPath) return;
    openFile(`${rootPath}/${rel}`, rel.split("/").pop() ?? rel);
    setOpen(false);
    setQuery("");
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      className="rounded-[14px]! max-w-4xl"
    >
      <Command shouldFilter={false}>
        <CommandInput
          placeholder={
            rootPath ? "Go to file…" : "Open a folder first (Ctrl+Shift+P)"
          }
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>No files found.</CommandEmpty>
          {results.map((rel) => (
            <CommandItem key={rel} value={rel} onSelect={() => select(rel)}>
              <FileIcon name={rel} className="size-4" />
              <span className="truncate">{rel}</span>
            </CommandItem>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
