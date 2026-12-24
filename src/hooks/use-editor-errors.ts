"use client";

import { useState } from "react";
import type { Path, UseFormReturn } from "react-hook-form";
import type { ZodIssue } from "zod";
import { EditorSection } from "@/lib/types";
import type {
  CleanedEditorValues,
  RecipeEditorValues,
} from "@/lib/types/recipe-types";

const FIELD_SECTIONS: Record<string, EditorSection> = {
  title: EditorSection.BASICS,
  description: EditorSection.BASICS,
  servings: EditorSection.BASICS,
  prepTimeMinutes: EditorSection.BASICS,
  cookTimeMinutes: EditorSection.BASICS,
  totalTimeMinutes: EditorSection.BASICS,
  difficulty: EditorSection.BASICS,
  cuisine: EditorSection.BASICS,
  ingredients: EditorSection.INGREDIENTS,
  instructions: EditorSection.METHOD,
  tags: EditorSection.DETAILS,
  sourceUrl: EditorSection.DETAILS,
  sourceName: EditorSection.DETAILS,
  videoUrl: EditorSection.DETAILS,
  extraNotes: EditorSection.DETAILS,
  swatch: EditorSection.DETAILS,
  nutrition: EditorSection.NUTRITION,
  isPublic: EditorSection.SHARING,
};

// Puts validation problems on the fields they belong to, and marks the
// sections that have any.
export function useEditorErrors(form: UseFormReturn<RecipeEditorValues>) {
  const [sectionErrors, setSectionErrors] = useState<
    Partial<Record<EditorSection, string>>
  >({});
  const [errorSections, setErrorSections] = useState<Set<EditorSection>>(
    () => new Set(),
  );

  const clearErrors = () => {
    form.clearErrors();
    setSectionErrors({});
    setErrorSections(new Set());
  };

  const showErrors = (issues: ZodIssue[], cleaned: CleanedEditorValues) => {
    const sections = new Set<EditorSection>();
    const arrayErrors: Partial<Record<EditorSection, string>> = {};
    let firstField: Path<RecipeEditorValues> | null = null;

    for (const issue of issues) {
      const [root, index, field] = issue.path;
      const section = FIELD_SECTIONS[String(root)] ?? EditorSection.BASICS;
      sections.add(section);

      if (
        (root === "ingredients" || root === "instructions") &&
        typeof index === "number"
      ) {
        const rows =
          root === "ingredients"
            ? cleaned.ingredientRows
            : cleaned.instructionRows;
        const path =
          `${root}.${rows[index]}.${String(field)}` as Path<RecipeEditorValues>;
        form.setError(path, { message: issue.message });
        firstField ??= path;
      } else if (root === "ingredients" || root === "instructions") {
        arrayErrors[section] = issue.message;
      } else if (root === "nutrition" && typeof index === "string") {
        const path = `nutrition.${index}` as Path<RecipeEditorValues>;
        form.setError(path, { message: issue.message });
        firstField ??= path;
      } else {
        const path = String(root) as Path<RecipeEditorValues>;
        form.setError(path, { message: issue.message });
        firstField ??= path;
      }
    }

    setSectionErrors(arrayErrors);
    setErrorSections(sections);
    if (firstField) {
      form.setFocus(firstField);
    } else {
      const [first] = [...sections];
      if (first)
        document.getElementById(first)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return { sectionErrors, errorSections, clearErrors, showErrors };
}
