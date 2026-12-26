"use client";

import { Suspense, useState } from "react";
import { KeyboardShortcutProvider } from "@/components/layout/keyboard-shortcut-provider";
import { SharingPreferenceProvider } from "@/components/layout/sharing-preference-provider";
import { TimeZoneCookie } from "@/components/layout/time-zone-cookie";
import { GlobalSearchModal } from "@/components/modals/global-search-modal";
import { AppSidebar } from "@/components/navigation/app-sidebar";
import { AppTopbar } from "@/components/navigation/app-topbar";
import { LibraryReturnTracker } from "@/components/navigation/library-return";
import { MobileTabBar } from "@/components/navigation/mobile-tab-bar";
import { NavCountsProvider } from "@/components/navigation/nav-counts-provider";
import { GlobalShortcuts } from "@/components/navigation/shortcut-actions";
import { useGlobalSearchShortcut } from "@/hooks/use-keyboard-shortcuts";
import type { KeyboardShortcutSettings, NavCounts } from "@/lib/types";

interface AppShellProps {
  user: {
    id: string;
    name?: string | null;
    email: string;
  };
  counts: Promise<NavCounts>;
  shortcuts: Promise<KeyboardShortcutSettings>;
  sharesByDefault: boolean;
  household: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  user,
  counts,
  shortcuts,
  sharesByDefault,
  household,
  children,
}: AppShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  useGlobalSearchShortcut(() => setSearchOpen(true));

  return (
    <NavCountsProvider counts={counts}>
      <KeyboardShortcutProvider settings={shortcuts}>
        <GlobalShortcuts onOpenSearch={() => setSearchOpen(true)} />
        <TimeZoneCookie />
        <Suspense fallback={null}>
          <LibraryReturnTracker />
        </Suspense>
        <div className="flex min-h-dvh bg-background">
          <AppSidebar counts={counts} household={household} />
          <div className="flex min-w-0 flex-1 flex-col">
            <AppTopbar user={user} onOpenSearch={() => setSearchOpen(true)} />
            <main
              id="main"
              className="w-full max-w-[1360px] flex-1 px-5 pt-5 pb-28 lg:px-9 lg:pt-6 lg:pb-12"
            >
              <SharingPreferenceProvider sharesByDefault={sharesByDefault}>
                {children}
              </SharingPreferenceProvider>
            </main>
          </div>
          <MobileTabBar counts={counts} />
          <GlobalSearchModal
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            userId={user.id}
          />
        </div>
      </KeyboardShortcutProvider>
    </NavCountsProvider>
  );
}
