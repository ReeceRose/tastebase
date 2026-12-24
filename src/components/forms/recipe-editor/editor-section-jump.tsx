"use client";

import { ChevronDown } from "lucide-react";
import { useRef } from "react";
import {
  EDITOR_SECTIONS,
  SECTION_IDS,
} from "@/components/forms/recipe-editor/editor-section-nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActiveSection } from "@/hooks/use-active-section";
import type { EditorSection } from "@/lib/types";

interface EditorSectionJumpProps {
  sectionsWithErrors: Set<EditorSection>;
}

const fixClass =
  "rounded-full bg-destructive px-2 py-0.5 text-caption text-destructive-foreground";

export function EditorSectionJump({
  sectionsWithErrors,
}: EditorSectionJumpProps) {
  const activeSection = useActiveSection(SECTION_IDS);
  const target = useRef<EditorSection | null>(null);
  const current = EDITOR_SECTIONS.find(({ id }) => id === activeSection);

  const goToTarget = (event: Event) => {
    const section = target.current && document.getElementById(target.current);
    target.current = null;
    if (!section) return;
    event.preventDefault();
    section.scrollIntoView();
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  };

  return (
    <div className="w-full lg:hidden">
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger className="flex h-11 w-full items-center gap-2 rounded-control border-2 border-foreground px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
          <span className="sr-only">Jump to a section. Now at </span>
          <span className="min-w-0 flex-1 truncate text-left">
            {current?.label}
          </span>
          {sectionsWithErrors.size > 0 && (
            <span className={fixClass}>{sectionsWithErrors.size} to fix</span>
          )}
          <ChevronDown aria-hidden className="size-4 shrink-0" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-(--radix-dropdown-menu-trigger-width)"
          onCloseAutoFocus={goToTarget}
        >
          {EDITOR_SECTIONS.map((section) => (
            <DropdownMenuItem
              key={section.id}
              aria-current={
                section.id === activeSection ? "location" : undefined
              }
              onSelect={() => {
                target.current = section.id;
              }}
              className="min-h-11 justify-between font-semibold aria-[current]:bg-muted"
            >
              {section.label}
              {sectionsWithErrors.has(section.id) && (
                <span className={fixClass}>Fix</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
