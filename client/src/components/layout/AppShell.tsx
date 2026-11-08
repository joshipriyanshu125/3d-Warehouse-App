import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { CommandPalette } from './CommandPalette';
import { useSites } from '@/hooks/useSites';
import { useRealtime } from '@/hooks/useRealtime';
import { useSiteStore } from '@/stores/site';

export function AppShell() {
  const { data } = useSites();
  const siteId = useSiteStore((state) => state.siteId);
  const setSiteId = useSiteStore((state) => state.setSiteId);
  useRealtime();

  useEffect(() => {
    if (!data?.sites?.length) return;
    const exists = data.sites.some((site) => site.id === siteId);
    if (!exists) setSiteId(data.sites[0].id);
  }, [data, siteId, setSiteId]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#edf4fd]">
      <TopBar />
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
      <CommandPalette />
    </div>
  );
}
