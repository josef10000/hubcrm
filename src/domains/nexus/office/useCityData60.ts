import { useMemo } from 'react';
import { authFetch } from '@/lib/authFetch';
import { useQuery } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { growthRequest } from '@/shared/growth/growthApi';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { CityData60 } from './cityTypes60';

export function useCityData60(enabled: boolean): CityData60 | undefined {
  const { isOwner, orgId, uid } = useOrgQueryScope();
  const privateView = useHubPrivacy();
  const allowed = Boolean(enabled && isOwner && orgId && uid && !privateView);
  const query = useQuery({
    queryKey: ['city-overview', orgId, uid],
    enabled: allowed,
    queryFn: async ({ signal }) => {
      const result = await growthRequest<CityData60>(orgId!, 'city-overview', undefined, {}, signal);
      if (!Array.isArray(result?.products) || typeof result.period !== 'string')
        throw new Error('Panorama indisponível.');
      return result;
    },
    retry: false,
    staleTime: 300000,
    gcTime: 1800000,
    refetchInterval: (query) => {
      const snapshot = query.state.data;
      if (
        query.state.status === 'error' ||
        (snapshot && snapshot.products.length + (snapshot.sales ?? 0) > 150)
      )
        return 1800000;
      return 300000;
    },
    refetchIntervalInBackground: false,
  });
  const shops = useQuery({
    queryKey: ['city-brands', orgId, uid],
    enabled: allowed && !!query.data?.products.some((p) => p.active && p.id.startsWith('offer:')),
    retry: false,
    staleTime: 900000,
    queryFn: async () => {
      const r = await authFetch('/api/system_handler?action=mail28', {
        method: 'POST',
        body: JSON.stringify({ op: 'cityBrands' }),
      });
      if (!r.ok) throw Error();
      const labels = new Map<string, { brand: string; brandColor: string }>();
      for (const b of (await r.json()).items)
        for (const id of b.productIds)
          if (!labels.has('offer:' + id)) labels.set('offer:' + id, { brand: b.name, brandColor: b.color });
      return labels;
    },
  });
  return useMemo(
    () =>
      !allowed || !query.isSuccess
        ? undefined
        : !shops.data
          ? query.data
          : { ...query.data, products: query.data.products.map((p) => ({ ...p, ...shops.data?.get(p.id) })) },
    [allowed, query.isSuccess, query.data, shops.data],
  );
}
