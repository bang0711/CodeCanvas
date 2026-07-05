import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import type { Extension } from "@codemirror/state";

/**
 * Islands Dark editor chrome + JetBrains-style warm syntax palette.
 * All colors are driven by CSS variables in index.css — nothing hardcoded here.
 */
const chrome = EditorView.theme(
  {
    "&": {
      backgroundColor: "var(--color-panel)",
      color: "var(--color-fg)",
      // font-size inherited from the pane container (settings-controlled)
    },
    ".cm-content": {
      fontFamily: "var(--font-mono)",
      caretColor: "var(--color-accent)",
      padding: "8px 0",
    },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--color-accent)" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground":
      { backgroundColor: "var(--cm-selection)" },
    ".cm-activeLine": { backgroundColor: "var(--cm-active-line)" },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "var(--color-fg)",
    },
    ".cm-gutters": {
      backgroundColor: "transparent",
      color: "var(--color-fg-dim)",
      border: "none",
      fontFamily: "var(--font-mono)",
    },
    ".cm-lineNumbers .cm-gutterElement": { padding: "0 12px 0 16px" },
    ".cm-foldGutter": { color: "var(--color-fg-dim)" },
    ".cm-matchingBracket": {
      backgroundColor: "var(--cm-bracket)",
      outline: "1px solid var(--cm-bracket-outline)",
    },
    ".cm-selectionMatch": { backgroundColor: "var(--cm-selection-match)" },
    ".cm-searchMatch": {
      backgroundColor: "var(--cm-search)",
      outline: "1px solid var(--cm-search-outline)",
    },
    ".cm-searchMatch.cm-searchMatch-selected": {
      backgroundColor: "var(--cm-search-selected)",
    },
    ".cm-panels": {
      backgroundColor: "var(--color-tab-inactive)",
      color: "var(--color-fg)",
      borderRadius: "6px",
    },
    ".cm-panels.cm-panels-bottom": { borderTop: "1px solid var(--color-border-lo)" },
    ".cm-tooltip": {
      backgroundColor: "var(--color-panel-hover)",
      border: "1px solid var(--color-border-hi)",
      borderRadius: "12px",
      color: "var(--color-fg)",
    },
    ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": {
      backgroundColor: "var(--cm-autocomplete-selected)",
      color: "var(--color-fg)",
    },
    // smooth typing: newly inserted chars fade in (JS-injected, always present)
    ".cc-type-in": { animation: "cc-type-in 130ms ease-out" },
    "@keyframes cc-type-in": {
      from: { opacity: 0 },
      to: { opacity: 1 },
    },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.moduleKeyword, t.operatorKeyword, t.controlKeyword], color: "var(--syntax-keyword)" },
  { tag: [t.string, t.special(t.string), t.character], color: "var(--syntax-string)" },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: "var(--syntax-function)" },
  { tag: [t.typeName, t.className, t.namespace, t.annotation], color: "var(--syntax-type)" },
  { tag: [t.number, t.bool, t.atom, t.null], color: "var(--syntax-number)" },
  { tag: [t.comment, t.blockComment, t.lineComment], color: "var(--syntax-comment)", fontStyle: "italic" },
  { tag: [t.variableName, t.propertyName, t.attributeName], color: "var(--color-fg)" },
  { tag: t.definition(t.variableName), color: "var(--color-fg)" },
  { tag: [t.operator, t.punctuation, t.separator], color: "var(--color-fg)" },
  { tag: [t.meta, t.processingInstruction], color: "var(--color-fg-dim)" },
  { tag: t.tagName, color: "var(--syntax-tag)" },
  { tag: t.heading, color: "var(--syntax-heading)", fontWeight: "bold" },
  { tag: t.link, color: "var(--syntax-link)", textDecoration: "underline" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.strong, fontWeight: "bold" },
  { tag: t.invalid, color: "var(--syntax-invalid)" },
]);

export const islandsDark: Extension = [chrome, syntaxHighlighting(highlight)];
