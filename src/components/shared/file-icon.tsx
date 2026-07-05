import { useMemo } from "react";
import { getIcon } from "material-file-icons";
import { cn } from "@/lib/utils";
import { useExtRuntimeStore } from "@/stores/ext-runtime";
import { useSvgFile } from "@/lib/ext/icon-theme";

/**
 * File-type icon. Uses the active extension icon theme when installed +
 * selected (SVG or icon-font glyph); otherwise the built-in Material set.
 * `className` sets the box size (e.g. "size-4").
 */
export function FileIcon({ name, className }: { name: string; className?: string }) {
  const iconVersion = useExtRuntimeStore((s) => s.iconVersion);
  const resolveFileIcon = useExtRuntimeStore((s) => s.resolveFileIcon);
  const icon = useMemo(
    () => resolveFileIcon(name, false),
    [name, resolveFileIcon, iconVersion],
  );
  const themedSvg = useSvgFile(icon?.kind === "svg" ? icon.path : null);

  if (icon?.kind === "font") {
    return (
      <span
        aria-hidden
        className={cn("inline-flex items-center justify-center shrink-0", className)}
        style={{ fontFamily: icon.fontFamily, color: icon.color }}
      >
        {icon.char}
      </span>
    );
  }

  const svg = themedSvg ?? getIcon(name).svg;
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 [&>svg]:size-full", className)}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
