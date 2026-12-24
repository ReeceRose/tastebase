const FOCUS_TRAP_SELECTOR =
  '[role="dialog"], [role="alertdialog"], [role="menu"]';

// The Clipboard API is missing on plain-HTTP addresses such as a server on the
// home network. The field goes inside an open dialog because its focus trap
// would take the selection away from one outside it.
function copyWithSelection(text: string): boolean {
  const focused =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const host = focused?.closest(FOCUS_TRAP_SELECTOR) ?? document.body;
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.opacity = "0";
  field.style.fontSize = "16px";
  host.append(field);
  try {
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    focused?.focus({ preventScroll: true });
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return copyWithSelection(text);
    }
  }
  return copyWithSelection(text);
}
