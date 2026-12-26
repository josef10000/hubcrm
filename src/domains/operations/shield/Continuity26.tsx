import { Link } from 'react-router-dom';
import type { DigitalAsset } from '@/shared/digitalAssets';
import { HubSelect } from '@/shared/components/HubSelect';
import { usePreference } from '@/shared/experience/SectionNav';

export function Continuity26({ orgId, assets }: { orgId: string; assets: DigitalAsset[] }) {
  const [destination, setDestination] = usePreference<string>('continuity26:' + orgId, '');
  const inventory = assets
    .filter(
      (a) =>
        a.active &&
        !a.archived &&
        ['domain', 'subdomain', 'site', 'server', 'subscription', 'integration', 'other'].includes(a.kind),
    )
    .sort(
      (a, b) => (a.renewalAt || Infinity) - (b.renewalAt || Infinity) || a.name.localeCompare(b.name, 'pt-BR'),
    );
  const now = Date.now();
  const urgent = inventory.filter((a) => a.renewalAt && a.renewalAt <= now + 30 * 86400000);
  const selected = inventory.find((a) => a.id === destination);
  return (
    <section className="space-y-3" aria-label="Inventário de continuidade">
      <h4 className="font-semibold">Domínios e serviços ativos</h4>
      {inventory.length ? (
        <>
          <p className="ops-note">
            {urgent.length} vencidos ou a vencer em 30 dias · {inventory.filter((a) => !a.renewalAt).length} sem
            data de renovação
          </p>
          <ul className="max-h-48 space-y-2 overflow-y-auto overscroll-contain" aria-label="Renovações">
            {inventory.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-1">
                <span>
                  {a.name} {a.provider && ' · ' + a.provider}
                </span>
                <span className={urgent.includes(a) ? 'text-amber-400' : 'ops-note'}>
                  {a.renewalAt
                    ? (a.renewalAt < now ? 'Prazo passado · ' : 'Renova em ') +
                      new Date(a.renewalAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
                    : 'Sem data'}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Cadastre os domínios e serviços em Ativos digitais.</p>
      )}
      <label className="block">
        Destino de backup de referência
        <HubSelect
          className="w-full"
          value={selected?.id ?? ''}
          onChange={(e) => setDestination(e.target.value)}
        >
          <option value="">Selecione um ativo</option>
          {inventory.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </HubSelect>
      </label>
      {destination && !selected && <p role="status">Destino fora da lista ativa. Confira o inventário.</p>}
      <p className="ops-note">
        Referência salva neste navegador. A seleção não transfere arquivos. Documente a pasta e o procedimento
        de restauração na biblioteca. Mantenha as senhas somente no cofre.
      </p>
      <nav className="flex flex-wrap gap-3 text-primary-400" aria-label="Ações de continuidade">
        <Link to="/business?tab=ativos">Revisar ativos</Link>
        <Link to="/business?tab=dependencias">Ver dependências</Link>
        <Link to="/operations?tab=secrets">Abrir cofre</Link>
        <Link to="/wiki">Consultar procedimentos</Link>
      </nav>
    </section>
  );
}
