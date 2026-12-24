// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText } from "@/lib/utils/copy-text";

function setClipboard(value: Partial<Clipboard> | null) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value });
}

function setExecCommand(run: () => boolean) {
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    value: vi.fn(run),
  });
}

function selectedText(): string {
  const field = document.activeElement;
  return field instanceof HTMLTextAreaElement
    ? field.value.slice(field.selectionStart, field.selectionEnd)
    : "";
}

describe("copyText", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    setClipboard(null);
  });

  it("uses the clipboard when there is one", async () => {
    const writeText = vi.fn().mockResolvedValue(null);
    setClipboard({ writeText });
    expect(await copyText("eggs")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("eggs");
  });

  it("copies a selection inside the open dialog on a plain-HTTP address", async () => {
    document.body.innerHTML = '<div role="dialog"><button>Copy</button></div>';
    const button = document.querySelector("button");
    button?.focus();
    let copied = "";
    let insideDialog = false;
    setExecCommand(() => {
      copied = selectedText();
      insideDialog = Boolean(
        document.activeElement?.closest('[role="dialog"]'),
      );
      return true;
    });

    expect(await copyText("2 eggs\n1 lemon")).toBe(true);
    expect(copied).toBe("2 eggs\n1 lemon");
    expect(insideDialog).toBe(true);
    expect(document.querySelector("textarea")).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("falls back when the browser refuses the clipboard", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("no")) });
    setExecCommand(() => true);
    expect(await copyText("eggs")).toBe(true);
  });

  it("says when nothing was copied", async () => {
    setExecCommand(() => false);
    expect(await copyText("eggs")).toBe(false);
  });
});
