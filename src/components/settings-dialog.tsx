import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useSettingsStore } from "@/stores/settings";
import { useExtRuntimeStore } from "@/stores/ext-runtime";
import { checkForUpdates } from "@/lib/updater";
import { useUiStore } from "@/stores/ui";
import { Row } from "@/components/settings-row";
import { NumberInput } from "@/components/number-input";

export function SettingsDialog() {
  const open = useUiStore((s) => s.settingsOpen);
  const setOpen = useUiStore((s) => s.setSettingsOpen);
  const editor = useSettingsStore((s) => s.editor);
  const terminal = useSettingsStore((s) => s.terminal);
  const appearance = useSettingsStore((s) => s.appearance);
  const setEditor = useSettingsStore((s) => s.setEditor);
  const setTerminal = useSettingsStore((s) => s.setTerminal);
  const setAppearance = useSettingsStore((s) => s.setAppearance);
  const reset = useSettingsStore((s) => s.reset);
  const registry = useExtRuntimeStore((s) => s.registry);
  const applyColorTheme = useExtRuntimeStore((s) => s.applyColorTheme);
  const applyIconTheme = useExtRuntimeStore((s) => s.applyIconTheme);
  const [updateMsg, setUpdateMsg] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg rounded-[14px]!">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto overflow-x-hidden pr-1">
          <p className="pb-1 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
            Editor
          </p>
          <Row label="Font Size">
            <NumberInput
              value={editor.fontSize}
              min={8}
              max={32}
              onChange={(v) => setEditor("fontSize", v)}
            />
          </Row>
          <Row label="Tab Size" hint="Spaces inserted per indent">
            <NumberInput
              value={editor.tabSize}
              min={1}
              max={8}
              onChange={(v) => setEditor("tabSize", v)}
            />
          </Row>
          <Row label="Word Wrap">
            <Switch
              checked={editor.wordWrap}
              onCheckedChange={(v) => setEditor("wordWrap", v)}
            />
          </Row>
          <Row label="Line Numbers">
            <Switch
              checked={editor.lineNumbers}
              onCheckedChange={(v) => setEditor("lineNumbers", v)}
            />
          </Row>
          <Row
            label="Smooth Caret Animation"
            hint="VS Code-style cursor easing"
          >
            <Switch
              checked={editor.smoothCaret}
              onCheckedChange={(v) => setEditor("smoothCaret", v)}
            />
          </Row>
          <Row label="Smooth Typing" hint="Inserted text fades in">
            <Switch
              checked={editor.smoothTyping}
              onCheckedChange={(v) => setEditor("smoothTyping", v)}
            />
          </Row>
          <Row label="Minimap" hint="Code overview on the right edge">
            <Switch
              checked={editor.minimap}
              onCheckedChange={(v) => setEditor("minimap", v)}
            />
          </Row>
          <Row
            label="Auto Save"
            hint="Save automatically after you stop typing"
          >
            <Switch
              checked={editor.autoSave}
              onCheckedChange={(v) => setEditor("autoSave", v)}
            />
          </Row>
          <Row
            label="Auto Save Delay"
            hint="Milliseconds of idle before saving"
          >
            <NumberInput
              value={editor.autoSaveDelay}
              min={200}
              max={10000}
              onChange={(v) => setEditor("autoSaveDelay", v)}
            />
          </Row>
          <Row label="Format On Save" hint="Run the formatter when saving">
            <Switch
              checked={editor.formatOnSave}
              onCheckedChange={(v) => setEditor("formatOnSave", v)}
            />
          </Row>
          <Row label="Formatter" hint="Prettier (js/ts/css/html/json/md/yaml)">
            <Select
              value={editor.formatter}
              onValueChange={(v) =>
                setEditor("formatter", v as "prettier" | "none")
              }
            >
              <SelectTrigger size="sm" className="w-28 rounded-[12px]! text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prettier">Prettier</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
          </Row>

          <p className="pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
            Terminal
          </p>
          <Row label="Font Size">
            <NumberInput
              value={terminal.fontSize}
              min={8}
              max={32}
              onChange={(v) => setTerminal("fontSize", v)}
            />
          </Row>
          <Row label="Cursor Blink">
            <Switch
              checked={terminal.cursorBlink}
              onCheckedChange={(v) => setTerminal("cursorBlink", v)}
            />
          </Row>

          <p className="pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
            Appearance
          </p>
          <Row
            label="Color Theme"
            hint="Built-in or from an installed extension"
          >
            <Select
              value={appearance.theme}
              onValueChange={(v) => {
                setAppearance("theme", v);
                void applyColorTheme(v);
              }}
            >
              <SelectTrigger size="sm" className="w-44 rounded-[12px]! text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="islands">Islands Dark (built-in)</SelectItem>
                {registry.themes.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <Row
            label="File Icon Theme"
            hint="Built-in or from an installed extension"
          >
            <Select
              value={appearance.iconTheme}
              onValueChange={(v) => {
                setAppearance("iconTheme", v);
                void applyIconTheme(v);
              }}
            >
              <SelectTrigger size="sm" className="w-44 rounded-[12px]! text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="material">Material (built-in)</SelectItem>
                {registry.iconThemes.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          <Row label="Wrap Tabs" hint="Wrap to a new line instead of scrolling">
            <Switch
              checked={appearance.wrapTabs}
              onCheckedChange={(v) => setAppearance("wrapTabs", v)}
            />
          </Row>
          <Row label="Sidebar Position" hint="Which side the sidebar docks">
            <Select
              value={appearance.sidebarSide}
              onValueChange={(v) =>
                setAppearance("sidebarSide", v as "left" | "right")
              }
            >
              <SelectTrigger size="sm" className="w-28 rounded-[12px]! text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Left</SelectItem>
                <SelectItem value="right">Right</SelectItem>
              </SelectContent>
            </Select>
          </Row>

          <p className="pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
            Updates
          </p>
          <Row
            label="Check for Updates"
            hint={updateMsg || "Download the latest CodeCanvas release"}
          >
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => void checkForUpdates(setUpdateMsg)}
            >
              Check
            </Button>
          </Row>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={reset}
          className="self-start"
        >
          Reset to Defaults
        </Button>
      </DialogContent>
    </Dialog>
  );
}
