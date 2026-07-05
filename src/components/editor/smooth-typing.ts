import { RangeSetBuilder } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";

const DURATION = 130;
const MAX_INSERT = 24; // animate typing, not big pastes

const mark = Decoration.mark({ class: "cc-type-in" });

type Born = { from: number; to: number; born: number };

/** VS Code-style "smooth typing": newly inserted text fades in briefly. */
export const smoothTyping = ViewPlugin.fromClass(
  class {
    decos: DecorationSet = Decoration.none;
    live: Born[] = [];
    timer: number | undefined;

    constructor(readonly view: EditorView) {}

    update(u: ViewUpdate) {
      const now = Date.now();
      if (u.docChanged) {
        this.live = this.live
          .map((m) => ({
            from: u.changes.mapPos(m.from, 1),
            to: u.changes.mapPos(m.to, 1),
            born: m.born,
          }))
          .filter((m) => m.to > m.from);
        u.changes.iterChanges((_fa, _ta, fromB, toB, inserted) => {
          const len = toB - fromB;
          if (len > 0 && len <= MAX_INSERT && inserted.lines === 1) {
            this.live.push({ from: fromB, to: toB, born: now });
          }
        });
      }
      this.live = this.live.filter((m) => now - m.born < DURATION);
      this.rebuild();
      this.schedule();
    }

    rebuild() {
      const b = new RangeSetBuilder<Decoration>();
      let lastTo = -1;
      for (const m of [...this.live].sort((a, c) => a.from - c.from)) {
        if (m.from < lastTo) continue; // skip overlaps (RangeSetBuilder needs sorted+disjoint)
        b.add(m.from, m.to, mark);
        lastTo = m.to;
      }
      this.decos = b.finish();
    }

    // force a re-render to drop expired marks (empty tx re-runs update)
    schedule() {
      if (this.timer !== undefined || this.live.length === 0) return;
      this.timer = window.setTimeout(() => {
        this.timer = undefined;
        this.view.dispatch({});
      }, DURATION);
    }

    destroy() {
      window.clearTimeout(this.timer);
    }
  },
  { decorations: (v) => v.decos },
);
