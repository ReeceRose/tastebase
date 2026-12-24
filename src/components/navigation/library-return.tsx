"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LIBRARY_PATH,
  nextLibraryReturn,
  readLibraryReturn,
  saveLibraryReturn,
} from "@/lib/utils/library-return";

export function LibraryReturnTracker() {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    saveLibraryReturn(nextLibraryReturn(readLibraryReturn(), pathname, query));
  }, [pathname, query]);

  return null;
}

export function LibraryReturnLink() {
  const [filtered, setFiltered] = useState<string | null>(null);

  useEffect(() => {
    setFiltered(readLibraryReturn());
  }, []);

  return (
    <Link
      href={filtered ?? LIBRARY_PATH}
      className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ArrowLeft className="size-4" />
      {filtered ? "Back to filtered recipes" : "All recipes"}
    </Link>
  );
}
