"use client";

import { createContext, useContext } from "react";

const SharesByDefaultContext = createContext(true);

interface SharingPreferenceProviderProps {
  sharesByDefault: boolean;
  children: React.ReactNode;
}

export function SharingPreferenceProvider({
  sharesByDefault,
  children,
}: SharingPreferenceProviderProps) {
  return (
    <SharesByDefaultContext value={sharesByDefault}>
      {children}
    </SharesByDefaultContext>
  );
}

export function useSharesByDefault(): boolean {
  return useContext(SharesByDefaultContext);
}
