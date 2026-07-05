import { useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  RiDownloadLine,
  RiStarFill,
  RiLoader4Line,
  RiExternalLinkLine,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/stores/editor";
import { useExtensionsStore } from "@/stores/extensions";

const compact = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(1)}K`
      : String(n);

/** Full-page extension detail, rendered as an editor tab (VS Code style). */
export function ExtensionEditor() {
  const activePath = useEditorStore((s) => s.activePath);
  const openDetail = useExtensionsStore((s) => s.openDetail);
  const detail = useExtensionsStore((s) => s.detail);
  const readme = useExtensionsStore((s) => s.readme);
  const loading = useExtensionsStore((s) => s.loadingDetail);
  const install = useExtensionsStore((s) => s.install);
  const uninstall = useExtensionsStore((s) => s.uninstall);
  const installedMap = useExtensionsStore((s) => s.installed);
  const busy = useExtensionsStore((s) => s.busy);

  const id = activePath?.startsWith("ext:") ? activePath.slice(4) : null;
  const dot = id ? id.indexOf(".") : -1;
  const namespace = id && dot >= 0 ? id.slice(0, dot) : null;
  const name = id && dot >= 0 ? id.slice(dot + 1) : null;

  useEffect(() => {
    if (namespace && name) void openDetail(namespace, name);
  }, [namespace, name, openDetail]);

  const ready = detail && detail.namespace === namespace && detail.name === name;

  if (loading && !ready) {
    return (
      <div className="flex h-full items-center justify-center bg-panel text-fg-dim">
        <RiLoader4Line className="size-6 animate-spin" />
      </div>
    );
  }
  if (!ready) {
    return (
      <div className="flex h-full items-center justify-center bg-panel text-xs text-fg-dim">
        Extension not found.
      </div>
    );
  }

  const extId = `${detail.namespace}.${detail.name}`;
  const isInstalled = extId in installedMap;
  const isBusy = busy.includes(extId);

  return (
    <div className="h-full overflow-y-auto bg-panel">
      <div className="mx-auto max-w-3xl px-8 py-8">
        <div className="flex gap-5">
          {detail.icon ? (
            <img
              src={detail.icon}
              alt=""
              className="size-20 shrink-0 rounded-xl bg-panel-hover object-contain"
            />
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-panel-hover text-2xl font-semibold text-fg-dim">
              {detail.displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-fg">{detail.displayName}</h1>
            <p className="text-xs text-fg-dim">
              {detail.namespace} · v{detail.version}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-fg-dim">
              <span className="flex items-center gap-1">
                <RiDownloadLine className="size-3.5" />
                {compact(detail.downloadCount)}
              </span>
              {detail.averageRating != null && (
                <span className="flex items-center gap-1">
                  <RiStarFill className="size-3.5 text-warn" />
                  {detail.averageRating.toFixed(1)}
                  {detail.reviewCount ? ` (${detail.reviewCount})` : ""}
                </span>
              )}
              {detail.license && <span>{detail.license}</span>}
              {detail.repository && (
                <button
                  className="flex items-center gap-1 hover:text-fg"
                  onClick={() => void openUrl(detail.repository!)}
                >
                  <RiExternalLinkLine className="size-3.5" />
                  Repository
                </button>
              )}
            </div>
            <div className="mt-3">
              {isInstalled ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isBusy}
                  onClick={() => void uninstall(extId)}
                >
                  {isBusy ? <RiLoader4Line className="size-4 animate-spin" /> : "Uninstall"}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={isBusy}
                  onClick={() =>
                    void install({
                      namespace: detail.namespace,
                      name: detail.name,
                      version: detail.version,
                      displayName: detail.displayName,
                      description: detail.description,
                      downloadCount: detail.downloadCount,
                      averageRating: detail.averageRating,
                      icon: detail.icon,
                    })
                  }
                >
                  {isBusy ? <RiLoader4Line className="size-4 animate-spin" /> : "Install"}
                </Button>
              )}
            </div>
          </div>
        </div>

        {detail.categories?.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {detail.categories.map((c) => (
              <span
                key={c}
                className="rounded-full bg-panel-hover px-2.5 py-0.5 text-[11px] text-fg-dim"
              >
                {c}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-6 border-t border-border-lo pt-6 text-sm leading-relaxed text-fg [&_a]:text-accent [&_code]:rounded [&_code]:bg-panel-hover [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-panel-hover [&_pre]:p-3 [&_table]:text-xs">
          {readme ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children }) => (
                  <button
                    className="text-accent hover:underline"
                    onClick={() => href && void openUrl(href)}
                  >
                    {children}
                  </button>
                ),
                img: ({ src, alt }) =>
                  typeof src === "string" && src.startsWith("http") ? (
                    <img src={src} alt={alt ?? ""} className="my-2 max-w-full rounded" />
                  ) : null,
              }}
            >
              {readme}
            </ReactMarkdown>
          ) : (
            <p className="text-fg-dim">{detail.description || "No README provided."}</p>
          )}
        </div>
      </div>
    </div>
  );
}
