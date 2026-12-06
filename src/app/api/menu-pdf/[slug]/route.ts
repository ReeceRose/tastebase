import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { loadMenuDetail } from "@/lib/menus/menu-detail";
import { renderMenuPdf } from "@/lib/pdf/render-menu-pdf";
import { menuPdfFilename } from "@/lib/utils/menu-pdf-url";
import { measurementSystemFor } from "@/lib/utils/user-preferences";
import { menuPdfQuerySchema } from "@/lib/validations/menu-schemas";

const logger = createOperationLogger("menu-pdf");

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = menuPdfQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!query.success) {
    return NextResponse.json({ error: "Invalid options" }, { status: 400 });
  }

  const { slug } = await params;

  try {
    const menu = await loadMenuDetail(slug, session.user.id);
    if (!menu) {
      return NextResponse.json({ error: "Menu not found" }, { status: 404 });
    }

    const {
      kind,
      theme,
      subtitle,
      descriptions,
      times,
      perCourse,
      paper,
      style,
      size,
      columns,
      dishes,
      download,
    } = query.data;
    const pdf = await renderMenuPdf(
      menu,
      {
        kind,
        theme,
        subtitle,
        showDescriptions: descriptions,
        showTimes: times,
        pagePerCourse: perCourse,
        paper,
        listStyle: style,
        listSize: size,
        twoColumns: columns === 2,
        showDishes: dishes,
      },
      measurementSystemFor(session.user.preferredWeightUnit ?? null),
      session.user.id,
    );

    const disposition = download ? "attachment" : "inline";
    return new NextResponse(pdf as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${menuPdfFilename(menu.slug, kind)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    logError(logger, "Menu PDF failed", error, { slug });
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
