import { cn } from "@/lib/utils";

/**
 * Material Symbols used by the app. The font is loaded in the root layout as a
 * subset containing only these glyphs, so add a name here before using it.
 * Keep the list alphabetical (the Google Fonts `icon_names` param requires it).
 */
export const MATERIAL_ICONS = [
  "checklist",
  "event",
  "flight",
  "medication",
  "restaurant",
  "work",
] as const;

export type MaterialIconName = (typeof MATERIAL_ICONS)[number];

export const materialSymbolsHref = `https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,1,0&icon_names=${MATERIAL_ICONS.join(",")}&display=block`;

export function MaterialIcon({
  name,
  className,
}: {
  name: MaterialIconName;
  className?: string;
}) {
  return (
    <span aria-hidden className={cn("material-symbols-rounded", className)}>
      {name}
    </span>
  );
}
