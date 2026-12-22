import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useOrgQueryScope } from '@/hooks/queries/useOrgQueryScope';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { valid } from './workspaceSession';
import { ExternalLink } from 'lucide-react';

export function MonitorTools({ href, expanded }: { href: string; expanded: boolean }) {
  const { uid, orgId, isOwner } = useOrgQueryScope();
  const client = useQueryClient();
  const masked = useHubPrivacy();
  const [tabs, setTabs] = useState(1);
  useEffect(() => {
    if (!uid || !orgId || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel('hub-monitor:' + orgId + ':' + uid);
    const peers = new Map<string, number>();
    const id = crypto.randomUUID();
    let last = 0;
    const ping = () => {
      const now = Date.now();
      peers.forEach((at, key) => {
        if (now - at > 45000) peers.delete(key);
      });
      setTabs(1 + peers.size);
      channel.postMessage({ id, event: 'ping' });
    };
    channel.onmessage = ({ data }) => {
      if (typeof data?.id !== 'string' || data.id.length > 64) return;
      if (data.event === 'changed') {
        if (Date.now() - last < 1000) return;
        last = Date.now();
        void client.invalidateQueries({
          predicate: (q) => ['business', 'strategy'].includes(String(q.queryKey[0])) && q.queryKey[1] === orgId,
          refetchType: document.hidden ? 'none' : 'active',
        });
        return;
      }
      if (data.event === 'bye') peers.delete(data.id);
      else if (data.event === 'ping' || data.event === 'pong') {
        if (peers.size < 60) peers.set(data.id, Date.now());
        if (data.event === 'ping') channel.postMessage({ id, event: 'pong' });
      }
      setTabs(1 + peers.size);
    };
    const off = client.getMutationCache().subscribe((e) => {
      if (e.type === 'updated' && e.action.type === 'success') channel.postMessage({ id, event: 'changed' });
    });
    const show = () => {
      if (!document.hidden)
        void client.refetchQueries({
          predicate: (q) => q.state.isInvalidated && q.queryKey[1] === orgId,
          type: 'active',
        });
    };
    document.addEventListener('visibilitychange', show);
    const timer = setInterval(ping, 15000);
    ping();
    return () => {
      clearInterval(timer);
      off();
      document.removeEventListener('visibilitychange', show);
      channel.postMessage({ id, event: 'bye' });
      channel.close();
    };
  }, [orgId, uid, client]);
  if (!expanded) return null;
  return (
    <nav aria-label="Outros monitores" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-primary-400">
      <span className="text-text-muted">Abrir em outra guia · {masked ? '****' : tabs} com o Hub</span>
      {valid(href) && (
        <a className="inline-flex items-center gap-1" href={href} target="_blank" rel="noopener noreferrer">
          Tela atual <ExternalLink size={12} />
        </a>
      )}
      <a href="/world/" target="_blank" rel="noopener noreferrer">
        Hub City TV ↗
      </a>
      <a href="/workspace/office" target="_blank" rel="noopener noreferrer">
        Office ↗
      </a>
      {isOwner && (
        <>
          <a href="/business?tab=vendas" target="_blank" rel="noopener noreferrer">
            Vendas ↗
          </a>
          <Link to="/business?tab=dia">Meu dia →</Link>
        </>
      )}
    </nav>
  );
}
