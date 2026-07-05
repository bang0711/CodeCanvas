import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import type { ITheme } from "@xterm/xterm";
import { RiAddLine, RiCloseLine } from "@remixicon/react";
import { cn } from "@/lib/utils";
import { ptyKill, ptyResize, ptySpawn, ptyWrite } from "@/lib/ipc";
import { useSettingsStore } from "@/stores/settings";
import { useWorkspaceStore } from "@/stores/workspace";
import { useTerminalStore } from "@/stores/terminal";

// xterm needs concrete color values, so resolve the CSS variables from
// index.css at mount time — the palette stays defined entirely in CSS.
function readTerminalTheme(): ITheme {
  const s = getComputedStyle(document.documentElement);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return {
    background: v("--color-panel"),
    foreground: v("--color-fg"),
    cursor: v("--color-accent"),
    cursorAccent: v("--color-panel"),
    selectionBackground: v("--term-selection"),
    black: v("--color-canvas"),
    red: v("--color-err"),
    green: v("--color-ok"),
    yellow: v("--color-warn"),
    blue: v("--color-accent"),
    magenta: v("--color-magenta"),
    cyan: v("--color-cyan"),
    white: v("--color-fg"),
    brightBlack: v("--term-bright-black"),
    brightRed: v("--term-bright-red"),
    brightGreen: v("--term-bright-green"),
    brightYellow: v("--term-bright-yellow"),
    brightBlue: v("--term-bright-blue"),
    brightMagenta: v("--term-bright-magenta"),
    brightCyan: v("--term-bright-cyan"),
    brightWhite: v("--term-bright-white"),
  };
}

/** One xterm + PTY. Stays mounted while its session exists (hidden when not
 *  active) so the shell process survives tab switches. */
function TerminalInstance({ active }: { active: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const ptyIdRef = useRef<number | null>(null);
  const termSettings = useSettingsStore((s) => s.terminal);

  useEffect(() => {
    const term = termRef.current;
    if (!term) return;
    term.options.fontSize = termSettings.fontSize;
    term.options.cursorBlink = termSettings.cursorBlink;
    fitRef.current?.fit();
  }, [termSettings]);

  // re-fit + focus + resize the PTY when this tab becomes visible
  useEffect(() => {
    if (!active) return;
    const id = requestAnimationFrame(() => {
      fitRef.current?.fit();
      termRef.current?.focus();
      const term = termRef.current;
      if (term && ptyIdRef.current !== null) {
        void ptyResize(ptyIdRef.current, term.cols, term.rows);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [active]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const { fontSize, cursorBlink } = useSettingsStore.getState().terminal;
    const term = new Terminal({
      fontFamily: '"Dank Mono", "JetBrains Mono Variable", ui-monospace, monospace',
      fontSize,
      theme: readTerminalTheme(),
      cursorBlink,
      scrollback: 5000,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(el);
    fit.fit();
    termRef.current = term;
    fitRef.current = fit;

    let disposed = false;

    ptySpawn(useWorkspaceStore.getState().rootPath, term.cols, term.rows, (data) => {
      if (data.length === 0) {
        term.write("\r\n\x1b[90m[process exited]\x1b[0m\r\n");
        return;
      }
      term.write(data);
    })
      .then((id) => {
        if (disposed) {
          void ptyKill(id);
          return;
        }
        ptyIdRef.current = id;
      })
      .catch((err) => term.write(`\r\n\x1b[31m${String(err)}\x1b[0m\r\n`));

    const dataSub = term.onData((d) => {
      if (ptyIdRef.current !== null) void ptyWrite(ptyIdRef.current, d);
    });

    let resizeTimer: number | undefined;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (el.clientWidth === 0 || el.clientHeight === 0) return;
        fit.fit();
        if (ptyIdRef.current !== null) void ptyResize(ptyIdRef.current, term.cols, term.rows);
      }, 50);
    });
    ro.observe(el);
    term.focus();

    return () => {
      disposed = true;
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      dataSub.dispose();
      if (ptyIdRef.current !== null) void ptyKill(ptyIdRef.current);
      term.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn("h-full w-full pl-3 pt-2", !active && "hidden")}
    />
  );
}

export function TerminalPanel() {
  const sessions = useTerminalStore((s) => s.sessions);
  const activeId = useTerminalStore((s) => s.activeId);
  const addSession = useTerminalStore((s) => s.addSession);
  const closeSession = useTerminalStore((s) => s.closeSession);
  const setActive = useTerminalStore((s) => s.setActive);
  const ensureSession = useTerminalStore((s) => s.ensureSession);

  useEffect(() => {
    ensureSession();
  }, [ensureSession]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b border-border-lo px-2 py-1">
        {sessions.map((id, i) => (
          <div
            key={id}
            className={cn(
              "group flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-0.5 text-xs",
              id === activeId
                ? "bg-panel-hover text-fg"
                : "text-fg-dim hover:text-fg",
            )}
            onClick={() => setActive(id)}
          >
            <span>Terminal {i + 1}</span>
            <button
              className="flex size-3.5 items-center justify-center rounded opacity-0 hover:bg-border-hi/50 group-hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                closeSession(id);
              }}
              aria-label="Close terminal"
            >
              <RiCloseLine className="size-3" />
            </button>
          </div>
        ))}
        <button
          className="ml-1 flex size-5 items-center justify-center rounded text-fg-dim hover:bg-panel-hover hover:text-fg"
          onClick={addSession}
          aria-label="New terminal"
        >
          <RiAddLine className="size-3.5" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        {sessions.map((id) => (
          <div key={id} className={cn("absolute inset-0", id !== activeId && "hidden")}>
            <TerminalInstance active={id === activeId} />
          </div>
        ))}
      </div>
    </div>
  );
}
