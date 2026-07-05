import { useEditorStore } from "@/stores/editor";
import { useWorkspaceStore } from "@/stores/workspace";
import { languageLabel } from "@/components/editor/languages";

export function StatusBar() {
  const rootName = useWorkspaceStore((s) => s.rootName);
  const cursor = useEditorStore((s) => s.cursor);
  const activeName = useEditorStore(
    (s) => s.tabs.find((t) => t.path === s.activePath)?.name ?? null,
  );

  return (
    <footer className="flex h-6 shrink-0 select-none items-center justify-between px-4 text-[11px] text-fg-dim">
      <span>{rootName || "No folder open"}</span>
      <div className="flex items-center gap-4">
        {activeName && (
          <span>
            Ln {cursor.line}, Col {cursor.col}
          </span>
        )}
        <span>{languageLabel(activeName)}</span>
        <span>UTF-8</span>
      </div>
    </footer>
  );
}
