import { useSiteStore } from '@/stores/site';
import { useSites } from './useSites';

export function useCurrentSite() {
  const siteId = useSiteStore((state) => state.siteId);
  const sitesQuery = useSites();
  const sites = sitesQuery.data?.sites ?? [];
  const site = sites.find((item) => item.id === siteId) ?? sites[0] ?? null;

  return { site, sites, siteId, sitesQuery };
}
