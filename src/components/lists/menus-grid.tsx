import { MenuTile } from "@/components/cards/menu-tile";
import { NewMenuButton } from "@/components/modals/new-menu-button";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadError } from "@/components/ui/load-error";
import { getMenus } from "@/lib/server-actions/menu-actions";
import type { MenuSummary } from "@/lib/types/menu-types";
import { getRequestTimeZone } from "@/lib/utils/request-time-zone";
import { dayKeyIn } from "@/lib/utils/time-zone";

interface MenuSectionProps {
  title: string;
  menus: MenuSummary[];
}

function MenuSection({ title, menus }: MenuSectionProps) {
  if (menus.length === 0) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-heading">{title}</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {menus.map((menu) => (
          <li key={menu.id} className="grid">
            <MenuTile menu={menu} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function MenusGrid() {
  const [{ menus, error }, zone] = await Promise.all([
    getMenus(),
    getRequestTimeZone(),
  ]);

  if (error) return <LoadError message={error} />;

  if (menus.length === 0) {
    return (
      <EmptyState
        title="No menus yet"
        description="Plan a big meal: pick dishes for each course, set when they're served, and map out what to make ahead."
        action={<NewMenuButton />}
      />
    );
  }

  const today = dayKeyIn(new Date(), zone);
  const upcoming = menus
    .filter((menu) => menu.eventDate >= today)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const past = menus.filter((menu) => menu.eventDate < today);

  return (
    <div className="space-y-8">
      <MenuSection title="Coming up" menus={upcoming} />
      <MenuSection title="Past menus" menus={past} />
    </div>
  );
}
