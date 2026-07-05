// Pure decision for live-reloading an open file after an external change.
// Kept dependency-free so it's unit-testable without loading CodeMirror.

/** Reload an open doc from disk only when it's clean and actually differs.
 *  Dirty → keep the user's unsaved edits. Equal → our own save echo, no-op. */
export function shouldReload(diskText: string, docText: string, isDirty: boolean): boolean {
  if (isDirty) return false;
  return diskText !== docText;
}
