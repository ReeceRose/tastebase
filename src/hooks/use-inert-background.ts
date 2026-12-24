"use client";

import { type RefObject, useEffect } from "react";

// Everything around a full-screen layer stops taking focus while it's up.
// Elements directly in the body are left alone: dialogs and toasts live there.
export function useInertBackground(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hidden: Element[] = [];
    let node: Element | null = ref.current;
    while (node?.parentElement && node.parentElement !== document.body) {
      for (const sibling of node.parentElement.children) {
        if (sibling === node || sibling.hasAttribute("inert")) continue;
        sibling.setAttribute("inert", "");
        hidden.push(sibling);
      }
      node = node.parentElement;
    }
    return () => {
      for (const element of hidden) element.removeAttribute("inert");
    };
  }, [ref]);
}
