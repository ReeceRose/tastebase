"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface RecipeHeroDescriptionProps {
  text: string;
}

export function RecipeHeroDescription({ text }: RecipeHeroDescriptionProps) {
  const id = useId();
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [clipped, setClipped] = useState(false);

  useEffect(() => {
    if (open) return;
    const measure = () => {
      const element = paragraph.current;
      if (element) setClipped(element.scrollHeight > element.clientHeight + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  return (
    <div className="mt-3 lg:mt-4">
      <p
        ref={paragraph}
        id={id}
        className={cn(
          "max-w-[56ch] text-lead",
          !open && "line-clamp-2 lg:line-clamp-none",
        )}
      >
        {text}
      </p>
      {(clipped || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="min-h-9 rounded-sm text-meta underline decoration-2 underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring lg:hidden"
        >
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
