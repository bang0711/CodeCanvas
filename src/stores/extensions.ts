import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  extFetch,
  extGet,
  extInstall,
  extListInstalled,
  extSearch,
  extUninstall,
  type InstalledExtRaw,
} from "@/lib/ipc";

/** A search result from Open VSX. */
export interface MarketItem {
  namespace: string;
  name: string;
  version: string;
  displayName: string;
  description: string;
  downloadCount: number;
  averageRating?: number;
  icon?: string; // remote url
}

/** Full detail for the extension detail page. */
export interface ExtDetail {
  namespace: string;
  name: string;
  displayName: string;
  description: string;
  version: string;
  downloadCount: number;
  averageRating?: number;
  reviewCount?: number;
  icon?: string;
  license?: string;
  categories?: string[];
  tags?: string[];
  homepage?: string;
  repository?: string;
  timestamp?: string;
  versions?: string[];
  downloadUrl?: string;
}

/** package.json contribution points we can apply declaratively. */
export interface ExtManifest {
  name?: string;
  displayName?: string;
  description?: string;
  version?: string;
  publisher?: string;
  icon?: string;
  contributes?: {
    themes?: { label?: string; uiTheme?: string; path: string }[];
    iconThemes?: { id?: string; label?: string; path: string }[];
    grammars?: { language?: string; scopeName: string; path: string }[];
    snippets?: { language: string; path: string }[];
    languages?: unknown[];
  };
}

export interface InstalledExt {
  id: string; // <namespace>.<name>
  dir: string; // absolute, forward-slash
  namespace: string;
  name: string;
  version: string;
  displayName: string;
  description: string;
  icon?: string; // local file path
  manifest: ExtManifest;
}

const extId = (ns: string, n: string) => `${ns}.${n}`;

function parseInstalled(raw: InstalledExtRaw): InstalledExt | null {
  let m: ExtManifest;
  try {
    m = JSON.parse(raw.manifest) as ExtManifest;
  } catch {
    return null;
  }
  const [ns, ...rest] = raw.id.split(".");
  return {
    id: raw.id,
    dir: raw.dir,
    namespace: m.publisher ?? ns,
    name: m.name ?? rest.join("."),
    version: m.version ?? "",
    displayName: m.displayName ?? m.name ?? rest.join("."),
    description: m.description ?? "",
    icon: m.icon ? `${raw.dir}/${m.icon}` : undefined,
    manifest: m,
  };
}

interface ExtState {
  query: string;
  results: MarketItem[];
  searching: boolean;
  error: string | null;
  installed: Record<string, InstalledExt>;
  disabled: string[]; // persisted; everything else is enabled
  busy: string[]; // ids mid install/uninstall

  selected: { namespace: string; name: string } | null;
  detail: ExtDetail | null;
  readme: string | null;
  loadingDetail: boolean;

  setQuery: (q: string) => void;
  openDetail: (namespace: string, name: string) => Promise<void>;
  closeDetail: () => void;
  search: (q: string) => Promise<void>;
  refreshInstalled: () => Promise<void>;
  install: (item: MarketItem) => Promise<void>;
  uninstall: (id: string) => Promise<void>;
  toggleEnabled: (id: string) => void;
  isEnabled: (id: string) => boolean;
  isInstalled: (ns: string, n: string) => boolean;
}

export const useExtensionsStore = create<ExtState>()(
  persist(
    (set, get) => ({
      query: "",
      results: [],
      searching: false,
      error: null,
      installed: {},
      disabled: [],
      busy: [],
      selected: null,
      detail: null,
      readme: null,
      loadingDetail: false,

      setQuery: (query) => set({ query }),

      openDetail: async (namespace, name) => {
        set({
          selected: { namespace, name },
          detail: null,
          readme: null,
          loadingDetail: true,
          error: null,
        });
        const active = () => {
          const s = get().selected;
          return s?.namespace === namespace && s?.name === name;
        };
        try {
          const d = JSON.parse(await extGet(namespace, name)) as Record<string, unknown>;
          if (!active()) return;
          const files = (d.files ?? {}) as Record<string, string>;
          const repo = d.repository as string | { url?: string } | undefined;
          const allVersions = (d.allVersions ?? d.versions) as
            | Record<string, string>
            | undefined;
          const detail: ExtDetail = {
            namespace: String(d.namespace ?? namespace),
            name: String(d.name ?? name),
            displayName: String(d.displayName ?? d.name ?? name),
            description: String(d.description ?? ""),
            version: String(d.version ?? ""),
            downloadCount: Number(d.downloadCount ?? 0),
            averageRating: d.averageRating != null ? Number(d.averageRating) : undefined,
            reviewCount: d.reviewCount != null ? Number(d.reviewCount) : undefined,
            icon: files.icon,
            license: d.license as string | undefined,
            categories: d.categories as string[] | undefined,
            tags: d.tags as string[] | undefined,
            homepage: d.homepage as string | undefined,
            repository: typeof repo === "string" ? repo : repo?.url,
            timestamp: d.timestamp as string | undefined,
            versions: allVersions ? Object.keys(allVersions) : undefined,
            downloadUrl: files.download,
          };
          set({ detail, loadingDetail: false });
          if (files.readme) {
            const md = await extFetch(files.readme);
            if (active()) set({ readme: md });
          }
        } catch (err) {
          if (active()) set({ error: String(err), loadingDetail: false });
        }
      },

      closeDetail: () => set({ selected: null, detail: null, readme: null }),

      search: async (q) => {
        const query = q.trim();
        if (!query) {
          set({ results: [], error: null });
          return;
        }
        set({ searching: true, error: null });
        try {
          const raw = await extSearch(query, 40);
          const data = JSON.parse(raw) as {
            extensions?: Array<Record<string, unknown>>;
          };
          const results: MarketItem[] = (data.extensions ?? []).map((e) => ({
            namespace: String(e.namespace ?? ""),
            name: String(e.name ?? ""),
            version: String(e.version ?? ""),
            displayName: String(e.displayName ?? e.name ?? ""),
            description: String(e.description ?? ""),
            downloadCount: Number(e.downloadCount ?? 0),
            averageRating:
              e.averageRating != null ? Number(e.averageRating) : undefined,
            icon: (e.files as Record<string, string> | undefined)?.icon,
          }));
          set({ results, searching: false });
        } catch (err) {
          set({ error: String(err), searching: false, results: [] });
        }
      },

      refreshInstalled: async () => {
        try {
          const raw = await extListInstalled();
          const installed: Record<string, InstalledExt> = {};
          for (const r of raw) {
            const parsed = parseInstalled(r);
            if (parsed) installed[parsed.id] = parsed;
          }
          set({ installed });
        } catch (err) {
          set({ error: String(err) });
        }
      },

      install: async (item) => {
        const id = extId(item.namespace, item.name);
        if (get().busy.includes(id)) return;
        set((s) => ({ busy: [...s.busy, id], error: null }));
        try {
          // resolve the .vsix download url from the extension detail
          const detail = JSON.parse(await extGet(item.namespace, item.name)) as {
            files?: { download?: string };
          };
          const url = detail.files?.download;
          if (!url) throw new Error("no download available");
          await extInstall(item.namespace, item.name, url);
          await get().refreshInstalled();
        } catch (err) {
          set({ error: String(err) });
        } finally {
          set((s) => ({ busy: s.busy.filter((b) => b !== id) }));
        }
      },

      uninstall: async (id) => {
        if (get().busy.includes(id)) return;
        set((s) => ({ busy: [...s.busy, id], error: null }));
        try {
          await extUninstall(id);
          await get().refreshInstalled();
          set((s) => ({ disabled: s.disabled.filter((d) => d !== id) }));
        } catch (err) {
          set({ error: String(err) });
        } finally {
          set((s) => ({ busy: s.busy.filter((b) => b !== id) }));
        }
      },

      toggleEnabled: (id) =>
        set((s) => ({
          disabled: s.disabled.includes(id)
            ? s.disabled.filter((d) => d !== id)
            : [...s.disabled, id],
        })),

      isEnabled: (id) => !get().disabled.includes(id),
      isInstalled: (ns, n) => extId(ns, n) in get().installed,
    }),
    {
      name: "codecanvas.extensions",
      // only persist the enable/disable choices; installed list comes from disk
      partialize: (s) => ({ disabled: s.disabled }),
    },
  ),
);
