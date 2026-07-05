import { useEffect } from "react";
import { RiDownloadLine, RiStarFill, RiLoader4Line, RiCheckLine } from "@remixicon/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import {
  useExtensionsStore,
  type InstalledExt,
  type MarketItem,
} from "@/stores/extensions";

const compact = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(1)}K`
      : String(n);

const tabId = (ns: string, name: string) => `ext:${ns}.${name}`;

function Avatar({ src, name }: { src?: string; name: string }) {
  if (src)
    return (
      <img
        src={src}
        alt=""
        className="size-8 shrink-0 rounded-[6px] bg-panel-hover object-contain"
      />
    );
  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-[6px] bg-panel-hover text-xs font-semibold text-fg-dim">
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

function MarketRow({ item }: { item: MarketItem }) {
  const id = `${item.namespace}.${item.name}`;
  const installed = useExtensionsStore((s) => id in s.installed);
  const busy = useExtensionsStore((s) => s.busy.includes(id));
  const install = useExtensionsStore((s) => s.install);
  const uninstall = useExtensionsStore((s) => s.uninstall);
  const openExtension = useEditorStore((s) => s.openExtension);
  const selected = useEditorStore((s) => s.activePath === tabId(item.namespace, item.name));

  return (
    <div
      className={cn(
        "flex cursor-pointer gap-2.5 border-l-2 px-3 py-2 hover:bg-panel-hover",
        selected ? "border-accent bg-panel-hover" : "border-transparent",
      )}
      onClick={() => openExtension(tabId(item.namespace, item.name), item.displayName)}
    >
      <Avatar src={item.icon} name={item.displayName} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[13px] font-medium text-fg">
            {item.displayName}
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-2 text-[10px] text-fg-dim">
            {item.averageRating != null && (
              <span className="flex items-center gap-0.5">
                <RiStarFill className="size-3 text-warn" />
                {item.averageRating.toFixed(1)}
              </span>
            )}
            <span className="flex items-center gap-0.5">
              <RiDownloadLine className="size-3" />
              {compact(item.downloadCount)}
            </span>
          </span>
        </div>
        <p className="line-clamp-2 text-[11px] text-fg-dim">{item.description}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-[10px] text-fg-dim">{item.namespace}</span>
          {installed ? (
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto h-6 px-2 text-[11px]"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                void uninstall(id);
              }}
            >
              {busy ? <RiLoader4Line className="size-3 animate-spin" /> : "Uninstall"}
            </Button>
          ) : (
            <Button
              size="sm"
              className="ml-auto h-6 px-2 text-[11px]"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                void install(item);
              }}
            >
              {busy ? <RiLoader4Line className="size-3 animate-spin" /> : "Install"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function InstalledRow({ ext }: { ext: InstalledExt }) {
  const busy = useExtensionsStore((s) => s.busy.includes(ext.id));
  const enabled = useExtensionsStore((s) => !s.disabled.includes(ext.id));
  const toggleEnabled = useExtensionsStore((s) => s.toggleEnabled);
  const uninstall = useExtensionsStore((s) => s.uninstall);
  const openExtension = useEditorStore((s) => s.openExtension);
  const selected = useEditorStore((s) => s.activePath === tabId(ext.namespace, ext.name));

  return (
    <div
      className={cn(
        "flex cursor-pointer gap-2.5 border-l-2 px-3 py-2 hover:bg-panel-hover",
        selected ? "border-accent bg-panel-hover" : "border-transparent",
      )}
      onClick={() => openExtension(tabId(ext.namespace, ext.name), ext.displayName)}
    >
      <Avatar src={ext.icon} name={ext.displayName} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn("truncate text-[13px] font-medium", enabled ? "text-fg" : "text-fg-dim")}>
            {ext.displayName}
          </span>
          <span className="ml-auto shrink-0 text-[10px] text-fg-dim">v{ext.version}</span>
        </div>
        <p className="line-clamp-2 text-[11px] text-fg-dim">{ext.description}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-[10px] text-fg-dim">{ext.namespace}</span>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto h-6 px-2 text-[11px]"
            onClick={(e) => {
              e.stopPropagation();
              toggleEnabled(ext.id);
            }}
          >
            {enabled ? "Disable" : "Enable"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-[11px]"
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              void uninstall(ext.id);
            }}
          >
            {busy ? <RiLoader4Line className="size-3 animate-spin" /> : "Uninstall"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ExtensionsPanel() {
  const query = useExtensionsStore((s) => s.query);
  const results = useExtensionsStore((s) => s.results);
  const searching = useExtensionsStore((s) => s.searching);
  const error = useExtensionsStore((s) => s.error);
  const installed = useExtensionsStore((s) => s.installed);
  const setQuery = useExtensionsStore((s) => s.setQuery);
  const search = useExtensionsStore((s) => s.search);
  const refreshInstalled = useExtensionsStore((s) => s.refreshInstalled);

  useEffect(() => {
    void refreshInstalled();
  }, [refreshInstalled]);

  useEffect(() => {
    const t = setTimeout(() => void search(query), 350);
    return () => clearTimeout(t);
  }, [query, search]);

  const installedList = Object.values(installed);
  const showing = query.trim().length > 0;

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 select-none px-4 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-fg-dim">
        Extensions
      </div>
      <div className="shrink-0 px-3 pb-2">
        <Input
          value={query}
          placeholder="Search Open VSX…"
          onChange={(e) => setQuery(e.target.value)}
          className="h-7 rounded-[12px]! text-xs"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {error && <p className="px-4 py-1 text-xs text-err">{error}</p>}

        {showing ? (
          <>
            {searching && <p className="px-4 py-1 text-xs text-fg-dim">Searching…</p>}
            {!searching && results.length === 0 && !error && (
              <p className="px-4 py-1 text-xs text-fg-dim">No results.</p>
            )}
            {results.map((item) => (
              <MarketRow key={`${item.namespace}.${item.name}`} item={item} />
            ))}
          </>
        ) : (
          <>
            <p className="px-4 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-fg-dim">
              Installed — {installedList.length}
            </p>
            {installedList.length === 0 && (
              <p className="px-4 py-1 text-xs text-fg-dim">
                No extensions installed. Search above to browse Open VSX.
              </p>
            )}
            {installedList.map((ext) => (
              <InstalledRow key={ext.id} ext={ext} />
            ))}
          </>
        )}
      </div>
      {!showing && installedList.length > 0 && (
        <div className="flex shrink-0 items-center gap-1.5 border-t border-border-lo px-4 py-1.5 text-[10px] text-fg-dim">
          <RiCheckLine className="size-3 text-ok" />
          Themes &amp; syntax apply automatically
        </div>
      )}
    </div>
  );
}
