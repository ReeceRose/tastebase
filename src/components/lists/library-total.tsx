"use client";

import { Suspense, use } from "react";

interface TotalTextProps {
  total: Promise<number | null>;
  format: (total: number | null) => string;
}

interface LibraryTotalProps extends TotalTextProps {
  searchKey: string;
  isPending: boolean;
  waiting: string;
}

function TotalText({ total, format }: TotalTextProps) {
  return format(use(total));
}

export function LibraryTotal({
  total,
  format,
  searchKey,
  isPending,
  waiting,
}: LibraryTotalProps) {
  if (isPending) return waiting;
  return (
    <Suspense key={searchKey} fallback={waiting}>
      <TotalText total={total} format={format} />
    </Suspense>
  );
}
