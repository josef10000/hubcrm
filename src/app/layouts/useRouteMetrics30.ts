import { useEffect, useLayoutEffect } from 'react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { record, resetMetrics } from '@/shared/routeMetrics30';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';

export function useRouteMetrics30(path: string) {
  const { uid, orgId } = useOrgQueryScope();
  const hidden = useHubPrivacy();
  const scope = uid && orgId && !hidden ? JSON.stringify([uid, orgId]) : '';
  // Suspense temporarily detaches layout effects when loading another route.
  useEffect(() => {
    resetMetrics(scope);
    return () => resetMetrics('');
  }, [scope]);
  useLayoutEffect(() => {
    if (!scope) return;
    const start = performance.now();
    const onError = () => record(scope, path, 'errors');
    const onRejection = () => record(scope, path, 'rejections');
    const id = requestAnimationFrame(() => {
      if (!document.hidden) record(scope, path, 'frame', performance.now() - start);
    });
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    let observer: PerformanceObserver | undefined;
    if (
      typeof PerformanceObserver !== 'undefined' &&
      PerformanceObserver.supportedEntryTypes?.includes('longtask')
    ) {
      observer = new PerformanceObserver((entries) => {
        if (!document.hidden)
          for (const item of entries.getEntries())
            if (item.startTime >= start && item.duration >= 50) record(scope, path, 'stalls');
      });
      observer.observe({ entryTypes: ['longtask'] });
    }
    return () => {
      cancelAnimationFrame(id);
      observer?.disconnect();
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, [path, scope]);
}
