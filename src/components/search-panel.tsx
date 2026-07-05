import { useEffect, useMemo, useState } from "react";
import {
  RiArrowDownSLine as ChevronDown,
  RiArrowRightSLine as ChevronRight,
} from "@remixicon/react";
import { Input } from "@/components/ui/input";
import { FileIcon } from "@/components/shared/file-icon";
import { searchInFiles, type SearchMatch } from "@/lib/ipc";
import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";

export function SearchPanel() {
  const rootPath = useWorkspaceStore((s) => s.rootPath);
  const openFileAt = useEditorStore((s) => s.openFileAt);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggleGroup = (path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  useEffect(() => {
    if (!rootPath || query.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      setSearching(true);
      searchInFiles(rootPath, query)
        .then((r) => {
          if (!cancelled) setResults(r);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, rootPath]);

  const groups = useMemo(() => {
    const byFile = new Map<string, SearchMatch[]>();
    for (const r of results) {
      const list = byFile.get(r.path);
      if (list) list.push(r);
      else byFile.set(r.path, [r]);
    }
    return [...byFile.entries()];
  }, [results]);

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 select-none px-4 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
        Search
      </div>
      <div className="shrink-0 px-3 pb-2">
        <Input
          autoFocus
          value={query}
          placeholder={rootPath ? "Search files…" : "Open a folder first"}
          disabled={!rootPath}
          onChange={(e) => setQuery(e.target.value)}
          className="h-7 rounded-[12px]! text-xs"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {searching && <p className="px-4 py-1 text-xs text-fg-dim">Searching…</p>}
        {!searching && query.trim().length >= 2 && results.length === 0 && (
          <p className="px-4 py-1 text-xs text-fg-dim">No results.</p>
        )}
        {groups.map(([path, matches]) => {
          const isCollapsed = collapsed.has(path);
          return (
            <div key={path} className="mb-1">
              <button
                className="flex w-full items-center gap-1.5 px-2 py-1 text-left text-xs font-medium text-fg hover:bg-panel-hover"
                onClick={() => toggleGroup(path)}
              >
                {isCollapsed ? (
                  <ChevronRight className="size-3.5 shrink-0 text-fg-dim" />
                ) : (
                  <ChevronDown className="size-3.5 shrink-0 text-fg-dim" />
                )}
                <FileIcon name={path} className="size-3.5" />
                <span className="truncate">{path}</span>
                <span className="ml-auto shrink-0 text-fg-dim">{matches.length}</span>
              </button>
              {!isCollapsed &&
                matches.map((m) => (
                  <button
                    key={`${m.path}:${m.line}`}
                    className="block w-full truncate py-[2px] pl-10 pr-3 text-left text-xs text-fg-dim hover:bg-panel-hover hover:text-fg"
                    onClick={() =>
                      rootPath &&
                      openFileAt(`${rootPath}/${m.path}`, m.path.split("/").pop() ?? m.path, m.line)
                    }
                  >
                    <span className="mr-2 text-fg-dim/60">{m.line}</span>
                    {m.text}
                  </button>
                ))}
            </div>
          );
        })}
        {results.length >= 500 && (
          <p className="px-4 py-1 text-xs text-warn">Showing first 500 matches.</p>
        )}
      </div>
    </div>
  );
}
