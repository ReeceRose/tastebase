import { notFound } from "next/navigation";
import { MenuCourses } from "@/components/lists/menu-courses";
import { MenuTimeline } from "@/components/lists/menu-timeline";
import { MenuActions } from "@/components/modals/menu-actions";
import { CircleMotif } from "@/components/ui/circle-motif";
import { Panel } from "@/components/ui/panel";
import { getMenu } from "@/lib/server-actions/menu-actions";
import type { MeasurementUnit } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatCountdown, formatMenuDate, menuDishes } from "@/lib/utils/menus";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { swatchClasses } from "@/lib/utils/swatches";
import { dayKeyIn } from "@/lib/utils/time-zone";

interface MenuPageProps {
  slug: string;
  system: MeasurementUnit;
}

export async function MenuPage({ slug, system }: MenuPageProps) {
  const [menu, zone] = await Promise.all([getMenu(slug), getRequestTimeZone()]);
  if (!menu) notFound();

  const classes = swatchClasses(menu.swatch);
  const today = dayKeyIn(new Date(), zone);
  const dishCount = menuDishes(menu.courses).length;
  const facts = [
    formatMenuDate(menu.eventDate),
    menu.guestCount
      ? `${menu.guestCount} ${menu.guestCount === 1 ? "guest" : "guests"}`
      : null,
    `${dishCount} ${dishCount === 1 ? "dish" : "dishes"}`,
    menu.isOwner ? null : `Planned by ${menu.ownerName}`,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <section
        className={cn(
          "relative overflow-hidden rounded-hero p-6 lg:p-9",
          classes.bg,
          classes.fg,
        )}
      >
        <CircleMotif
          className={cn("-right-16 -bottom-24 size-[260px]", classes.deep)}
        />
        <div className="relative space-y-3">
          <p className="text-meta font-semibold opacity-85">
            {formatCountdown(menu.eventDate, today)}
          </p>
          <h1 className="text-[34px] leading-none font-extrabold tracking-[-0.03em] wrap-break-word lg:text-display">
            {menu.title}
          </h1>
          <p className="text-lead opacity-90">{facts.join(" · ")}</p>
          <MenuActions menu={menu} system={system} />
        </div>
      </section>

      {menu.notes && (
        <Panel title="Notes">
          <p className="whitespace-pre-line text-body">{menu.notes}</p>
        </Panel>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <MenuCourses menu={menu} />
        <MenuTimeline menu={menu} />
      </div>
    </div>
  );
}
