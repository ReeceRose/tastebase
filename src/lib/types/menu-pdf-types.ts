import type { MenuDetail, MenuPdfChoices } from "@/lib/types/menu-types";

export interface MenuCardProps {
  menu: MenuDetail;
  choices: MenuPdfChoices;
  dateLabel: string;
}
