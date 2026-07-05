import { useEffect, useRef, useState } from "react";
import { EditorState, type Extension } from "@codemirror/state";
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  rectangularSelection,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
} from "@codemirror/language";
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
} from "@codemirror/autocomplete";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { showMinimap } from "@replit/codemirror-minimap";
import { confirm } from "@tauri-apps/plugin-dialog";
import { cn } from "@/lib/utils";
import { islandsDark } from "./cm-theme";
import { smoothTyping } from "./smooth-typing";
import { languageFor } from "./languages";
import { readFile, writeFile } from "@/lib/ipc";
import { useEditorStore } from "@/stores/editor";
import { useSettingsStore, type Settings } from "@/stores/settings";
import { useExtRuntimeStore } from "@/stores/ext-runtime";
import { formatCode } from "@/lib/formatter";
import { shouldReload } from "@/lib/reload";
import { WelcomeOverlay } from "./welcome-overlay";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  RiFileCopyLine,
  RiScissorsCutLine,
  RiClipboardLine,
  RiTextBlock,
} from "@remixicon/react";

/** One EditorView, many EditorStates — the standard CM6 multi-document
 *  pattern. States live outside React to avoid re-render storms. */
const docStates = new Map<string, EditorState>();
let view: EditorView | null = null;
let viewPath: string | null = null;
let autoSaveTimer: number | undefined;

/** Above this size syntax highlighting janks; open as plain text. */
const PLAIN_TEXT_THRESHOLD = 1_500_000;

function baseExtensions(ed: Settings["editor"]): Extension[] {
  const exts: Extension[] = [
    history(),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    indentUnit.of(" ".repeat(ed.tabSize)),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...completionKeymap,
      indentWithTab,
    ]),
    islandsDark,
  ];
  if (ed.lineNumbers) exts.push(lineNumbers(), highlightActiveLineGutter(), foldGutter());
  if (ed.wordWrap) exts.push(EditorView.lineWrapping);
  if (ed.minimap)
    exts.push(
      showMinimap.compute([], () => ({
        create: () => ({ dom: document.createElement("div") }),
        displayText: "blocks",
        showOverlay: "always",
      })),
    );
  if (ed.smoothTyping) exts.push(smoothTyping);
  return exts;
}

function commonExtensions(path: string, name: string): Extension[] {
  const rt = useExtRuntimeStore.getState();
  const snip = rt.snippetSourceFor(name);
  return [
    ...baseExtensions(useSettingsStore.getState().editor),
    // per-language comments / auto-close / folding from language-configuration.json
    ...rt.langConfigExtensionsFor(name),
    autocompletion(snip ? { override: [snip] } : {}),
    EditorView.updateListener.of((u) => {
      if (u.docChanged) {
        useEditorStore.getState().setDirty(path, true);
        const ed = useSettingsStore.getState().editor;
        if (ed.autoSave) {
          window.clearTimeout(autoSaveTimer);
          autoSaveTimer = window.setTimeout(() => {
            if (viewPath === path) void saveActiveFile(false);
          }, ed.autoSaveDelay);
        }
      }
      if (u.selectionSet || u.docChanged) {
        const head = u.state.selection.main.head;
        const line = u.state.doc.lineAt(head);
        useEditorStore.getState().setCursor(line.number, head - line.from + 1);
      }
    }),
  ];
}

function lezerLang(name: string, size: number): Extension[] {
  if (size > PLAIN_TEXT_THRESHOLD) return [];
  const lang = languageFor(name);
  return lang ? [lang] : [];
}

// sync (Lezer) — used when rebuilding cached states on a settings change
function extensionsFor(path: string, name: string, size: number): Extension[] {
  return [...commonExtensions(path, name), ...lezerLang(name, size)];
}

// async — prefers an installed TextMate grammar over Lezer (used on open)
async function docExtensions(
  path: string,
  name: string,
  size: number,
): Promise<Extension[]> {
  const common = commonExtensions(path, name);
  const grammar = await useExtRuntimeStore.getState().grammarExtensionFor(name);
  return grammar ? [...common, grammar] : [...common, ...lezerLang(name, size)];
}

// Rebuild cached editor states when editor settings change, preserving
// document text (incl. unsaved edits) and selections.
useSettingsStore.subscribe((s, prev) => {
  if (s.editor === prev.editor) return;
  for (const [path, st] of docStates) {
    const name = path.split(/[\\/]/).pop() ?? path;
    docStates.set(
      path,
      EditorState.create({
        doc: st.doc,
        selection: st.selection,
        extensions: extensionsFor(path, name, st.doc.length),
      }),
    );
  }
  if (view && viewPath) {
    const st = docStates.get(viewPath);
    if (st) view.setState(st);
  }
});

// Rebuild open editors when the color theme (token colors) OR the extension
// registry (new grammar / language-config after install/disable) changes.
// Rebuild the visible doc now; drop cached states so other tabs update on view.
useExtRuntimeStore.subscribe((s, prev) => {
  if (s.tokenRules === prev.tokenRules && s.registry === prev.registry) return;
  if (!view || !viewPath) return;
  const path = viewPath;
  const name = path.split(/[\\/]/).pop() ?? path;
  const { doc, selection } = view.state;
  docStates.clear();
  void docExtensions(path, name, doc.length).then((exts) => {
    if (!view || viewPath !== path) return;
    const state = EditorState.create({ doc, selection, extensions: exts });
    docStates.set(path, state);
    view.setState(state);
  });
});

/** Save the active file. `format` runs the formatter first when Format On Save
 *  is enabled (explicit saves format; auto-save passes false to skip it). */
export async function saveActiveFile(format = true) {
  if (!view || !viewPath || viewPath.startsWith("ext:")) return;
  const path = viewPath;
  const ed = useSettingsStore.getState().editor;
  let text = view.state.doc.toString();
  if (format && ed.formatOnSave && ed.formatter === "prettier") {
    const name = path.split(/[\\/]/).pop() ?? path;
    const formatted = await formatCode(name, text, ed.tabSize);
    if (view && viewPath === path && formatted != null && formatted !== text) {
      // A full-doc replace collapses the cursor to offset 0; reformatting also
      // shifts every offset. Keep the caret on the same line/column instead.
      const head = view.state.selection.main.head;
      const before = view.state.doc.lineAt(head);
      const line = before.number;
      const col = head - before.from;
      const next = EditorState.create({
        doc: formatted,
        selection: view.state.selection,
        extensions: [], // placeholder — real state below
      });
      const doc = next.doc;
      const targetLine = doc.line(Math.min(line, doc.lines));
      const anchor = Math.min(targetLine.from + col, targetLine.to);
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: formatted },
        selection: { anchor },
        scrollIntoView: true,
      });
      text = formatted;
    }
  }
  await writeFile(path, text);
  useEditorStore.getState().setDirty(path, false);
}

/** Re-read an open file after an external change (another IDE). Skips dirty
 *  files so unsaved edits are never clobbered; a no-op when disk == doc (which
 *  also absorbs the echo of our own writes). */
export async function reloadFromDisk(path: string) {
  if (path.startsWith("ext:")) return;
  const store = useEditorStore.getState();
  if (!store.tabs.some((t) => t.path === path) || store.dirty.has(path)) return;

  const visible = viewPath === path && !!view;
  const current = visible
    ? view!.state.doc.toString()
    : docStates.get(path)?.doc.toString();
  if (current === undefined) return; // not loaded yet

  let content: string;
  try {
    content = await readFile(path);
  } catch {
    return; // deleted/unreadable — leave the tab as-is
  }
  // re-check dirty (user may have typed during the await)
  if (!shouldReload(content, current, useEditorStore.getState().dirty.has(path))) return;

  if (viewPath === path && view) {
    const name = path.split(/[\\/]/).pop() ?? path;
    const anchor = Math.min(view.state.selection.main.head, content.length);
    const exts = await docExtensions(path, name, content.length);
    if (viewPath !== path || !view) return;
    const state = EditorState.create({ doc: content, selection: { anchor }, extensions: exts });
    docStates.set(path, state);
    view.setState(state);
  } else {
    docStates.delete(path); // re-read on next view
  }
}

export async function requestCloseTab(path: string) {
  const { dirty, closeTab } = useEditorStore.getState();
  if (dirty.has(path)) {
    const ok = await confirm("This file has unsaved changes. Close anyway?", {
      title: "Unsaved Changes",
      kind: "warning",
    });
    if (!ok) return;
  }
  docStates.delete(path);
  closeTab(path);
}

/** Close a batch of tabs, prompting once per dirty file (VS Code behaviour). */
async function closeMany(paths: string[]) {
  for (const p of paths) await requestCloseTab(p);
}

export function closeOtherTabs(keepPath: string) {
  const { tabs } = useEditorStore.getState();
  return closeMany(tabs.filter((t) => t.path !== keepPath).map((t) => t.path));
}

export function closeTabsToRight(fromPath: string) {
  const { tabs } = useEditorStore.getState();
  const idx = tabs.findIndex((t) => t.path === fromPath);
  if (idx === -1) return Promise.resolve();
  return closeMany(tabs.slice(idx + 1).map((t) => t.path));
}

export function closeSavedTabs() {
  const { tabs, dirty } = useEditorStore.getState();
  return closeMany(tabs.filter((t) => !dirty.has(t.path)).map((t) => t.path));
}

export function closeAllTabs() {
  const { tabs } = useEditorStore.getState();
  return closeMany(tabs.map((t) => t.path));
}

const emptyState = () =>
  EditorState.create({ doc: "", extensions: [islandsDark, EditorState.readOnly.of(true)] });

function jumpToPending(v: EditorView) {
  const { pendingLine, clearPendingLine } = useEditorStore.getState();
  if (!pendingLine) return;
  const line = v.state.doc.line(Math.min(pendingLine, v.state.doc.lines));
  v.dispatch({
    selection: { anchor: line.from },
    effects: EditorView.scrollIntoView(line.from, { y: "center" }),
  });
  clearPendingLine();
}

// Right-click editor actions, operating on the shared `view`.
function editorHasSelection() {
  return !!view && !view.state.selection.main.empty;
}
async function editorCopy() {
  if (!view) return;
  const { from, to } = view.state.selection.main;
  if (from === to) return;
  await navigator.clipboard.writeText(view.state.sliceDoc(from, to));
}
async function editorCut() {
  if (!view || view.state.readOnly) return;
  const { from, to } = view.state.selection.main;
  if (from === to) return;
  await navigator.clipboard.writeText(view.state.sliceDoc(from, to));
  view.dispatch({ changes: { from, to, insert: "" }, selection: { anchor: from } });
  view.focus();
}
async function editorPaste() {
  if (!view || view.state.readOnly) return;
  const text = await navigator.clipboard.readText();
  if (!text) return;
  const { from, to } = view.state.selection.main;
  view.dispatch({
    changes: { from, to, insert: text },
    selection: { anchor: from + text.length },
  });
  view.focus();
}
function editorSelectAll() {
  if (!view) return;
  view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
  view.focus();
}

export function EditorPane() {
  const containerRef = useRef<HTMLDivElement>(null);
  const activePath = useEditorStore((s) => s.activePath);
  const activeName = useEditorStore(
    (s) => s.tabs.find((t) => t.path === s.activePath)?.name ?? "",
  );
  const pendingLine = useEditorStore((s) => s.pendingLine);
  const fontSize = useSettingsStore((s) => s.editor.fontSize);
  const smoothCaret = useSettingsStore((s) => s.editor.smoothCaret);

  // jump when target file is already the active document
  useEffect(() => {
    if (view && pendingLine && viewPath === activePath) jumpToPending(view);
  }, [pendingLine, activePath]);

  useEffect(() => {
    if (!containerRef.current) return;
    const v = new EditorView({ state: emptyState(), parent: containerRef.current });
    view = v;
    return () => {
      v.destroy();
      if (view === v) {
        view = null;
        viewPath = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!view) return;
    // stash the outgoing document's state (unless its tab was closed)
    if (
      viewPath &&
      !viewPath.startsWith("ext:") &&
      useEditorStore.getState().tabs.some((t) => t.path === viewPath)
    ) {
      docStates.set(viewPath, view.state);
    }
    viewPath = activePath;
    if (!activePath) {
      view.setState(emptyState());
      return;
    }
    // extension tabs are rendered by an overlay; leave the editor content as-is
    if (activePath.startsWith("ext:")) return;
    const cached = docStates.get(activePath);
    if (cached) {
      view.setState(cached);
      view.focus();
      jumpToPending(view);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const content = await readFile(activePath);
        if (cancelled || viewPath !== activePath || !view) return;
        const exts = await docExtensions(activePath, activeName, content.length);
        if (cancelled || viewPath !== activePath || !view) return;
        const state = EditorState.create({ doc: content, extensions: exts });
        docStates.set(activePath, state);
        view.setState(state);
        view.focus();
        jumpToPending(view);
      } catch (err) {
        if (cancelled || viewPath !== activePath || !view) return;
        view.setState(
          EditorState.create({
            doc: String(err),
            extensions: [islandsDark, EditorState.readOnly.of(true)],
          }),
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activePath, activeName]);

  const [hasSelection, setHasSelection] = useState(false);

  return (
    <div className="relative min-h-0 flex-1">
      <ContextMenu
        onOpenChange={(open) => {
          if (open) setHasSelection(editorHasSelection());
        }}
      >
        <ContextMenuTrigger asChild disabled={!activePath}>
          <div
            ref={containerRef}
            className={cn("h-full", smoothCaret && "smooth-caret")}
            style={{ fontSize }}
          />
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem disabled={!hasSelection} onSelect={() => void editorCopy()}>
            <RiFileCopyLine />
            Copy
          </ContextMenuItem>
          <ContextMenuItem disabled={!hasSelection} onSelect={() => void editorCut()}>
            <RiScissorsCutLine />
            Cut
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => void editorPaste()}>
            <RiClipboardLine />
            Paste
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={editorSelectAll}>
            <RiTextBlock />
            Select All
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      {!activePath && <WelcomeOverlay />}
    </div>
  );
}
