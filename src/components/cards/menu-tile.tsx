import Link from "next/link";
import { CircleMotif, TILE_MOTIF_MOTION } from "@/components/ui/circle-motif";
import type { MenuSummary } from "@/lib/types/menu-types";
import { cn } from "@/lib/utils";
import { formatMenuDate } from "@/lib/utils/menus";
import { swatchClasses } from "@/lib/utils/swatches";

interface MenuTileProps {
  menu: MenuSummary;
}

export function MenuTile({ menu }: MenuTileProps) {
  const classes = swatchClasses(menu.swatch);
  const dishes = menu.dishCount === 1 ? "1 dish" : `${menu.dishCount} dishes`;
  const guests = menu.guestCount
    ? ` · ${menu.guestCount} ${menu.guestCount === 1 ? "guest" : "guests"}`
    : "";

  return (
    <Link
      href={`/menus/${menu.slug}`}
      className={cn(
        "group relative flex min-h-[200px] flex-col overflow-hidden rounded-tile p-5 outline-none transition-[filter] duration-150 hover:brightness-95 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        classes.bg,
        classes.fg,
      )}
    >
      <CircleMotif
        className={cn(
          "-right-10 -bottom-16 size-[130px] motion-safe:group-hover:scale-110 motion-safe:group-focus-visible:scale-110",
          TILE_MOTIF_MOTION,
          classes.deep,
        )}
      />
      <div className="relative flex flex-1 flex-col">
        <p className="text-meta opacity-85">{formatMenuDate(menu.eventDate)}</p>
        <h3 className="mt-1 text-[19px] leading-[1.05] font-extrabold tracking-[-0.02em] wrap-break-word sm:text-tile">
          {menu.title}
        </h3>
        <p className="mt-1 text-meta opacity-85">
          {dishes}
          {guests}
          {!menu.isOwner && ` · ${menu.ownerName}`}
        </p>
        {menu.previewTitles.length > 0 && (
          <ul className="mt-auto space-y-0.5 pt-4 pr-14 text-sm">
            {menu.previewTitles.map((title) => (
              <li key={title} className="truncate">
                {title}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  );
}
