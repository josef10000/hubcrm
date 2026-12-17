import { useQuery } from '@tanstack/react-query';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { growthRequest } from '@/shared/growth/growthApi';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { CityData60 } from './cityTypes60';

export function useCityData60(enabled:boolean):CityData60|undefined {
  const {isOwner,orgId,uid}=useOrgQueryScope();
  const privateView=useHubPrivacy();
  const allowed=Boolean(enabled&&isOwner&&orgId&&uid&&!privateView);
  const query=useQuery({
    queryKey:['city-overview',orgId,uid],
    enabled:allowed,
    queryFn:async({signal})=>{
      const result=await growthRequest<CityData60>(orgId!,'city-overview',undefined,{},signal);
      if(!Array.isArray(result?.products)||typeof result.period!=='string')throw new Error('Panorama indisponível.');
      return result;
    },
    retry:false,
    staleTime:300000,
    gcTime:1800000,
    refetchInterval:query=>{
      const snapshot=query.state.data;
      if(query.state.status==='error'||(snapshot&&snapshot.products.length+(snapshot.sales??0)>150))return 1800000;
      return 300000;
    },
    refetchIntervalInBackground:false,
  });
  return allowed&&query.isSuccess ? query.data : undefined;
}
