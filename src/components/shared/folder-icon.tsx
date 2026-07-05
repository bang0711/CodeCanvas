import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useExtRuntimeStore } from "@/stores/ext-runtime";
import { useSvgFile } from "@/lib/ext/icon-theme";

// Built-in Material Icon Theme default folder glyphs (inlined).
const CLOSED =
  '<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><path d="m6.922 3.768-.644-.536A1 1 0 0 0 5.638 3H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H7.562a1 1 0 0 1-.64-.232" fill="#90a4ae" /></svg>';
const OPEN =
  '<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><path d="M14.483 6H4.721a1 1 0 0 0-.949.684L2 12V5h12a1 1 0 0 0-1-1H7.562a1 1 0 0 1-.64-.232l-.644-.536A1 1 0 0 0 5.638 3H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h11l2.403-5.606A1 1 0 0 0 14.483 6" fill="#90a4ae" /></svg>';

/** Folder icon. Uses the active icon theme (SVG or icon-font) when installed,
 *  else the built-in glyph. */
export function FolderIcon({
  open,
  name,
  className,
}: {
  open?: boolean;
  name?: string;
  className?: string;
}) {
  const iconVersion = useExtRuntimeStore((s) => s.iconVersion);
  const resolveFileIcon = useExtRuntimeStore((s) => s.resolveFileIcon);
  const icon = useMemo(
    () => resolveFileIcon(name ?? "", true, open),
    [name, open, resolveFileIcon, iconVersion],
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

  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 [&>svg]:size-full", className)}
      dangerouslySetInnerHTML={{ __html: themedSvg ?? (open ? OPEN : CLOSED) }}
    />
  );
}
