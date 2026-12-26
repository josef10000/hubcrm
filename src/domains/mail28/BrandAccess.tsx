import { useState } from 'react';
import type { Item } from './contract';
import { HubSelect } from '@/shared/components/HubSelect';

const roles = {
  analyst: 'Analista · indicadores consolidados',
  editor: 'Editor · conteúdo, listas e segmentos sem fichas pessoais',
  manager: 'Gestor · conteúdo, contatos, exportação e jornadas',
};
export default function BrandAccess({
  brand,
  change,
}: {
  brand: Item;
  change: (data: object) => Promise<void>;
}) {
  const [busy, set] = useState(false);
  const [note, tell] = useState('');
  const [revoke, pick] = useState('');
  async function act(data: object) {
    set(true);
    tell('');
    try {
      await change(data);
      tell('Alterações salvas.');
      pick('');
    } catch {
      tell('Confira os dados. A conta precisa estar verificada e pertencer à sua organização.');
    } finally {
      set(false);
    }
  }
  return (
    <div className="space-y-5">
      <form
        key={brand.id}
        className="hub-panel grid gap-3 p-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void act({ ...Object.fromEntries(new FormData(e.currentTarget)), op: 'editBrand' });
        }}
      >
        <h2 className="sm:col-span-2">Identidade da marca</h2>
        {Object.entries({
          name: 'Marca',
          domain: 'Domínio',
          sender: 'E-mail do remetente',
          niche: 'Nicho',
          color: 'Cor principal',
        }).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              required
              defaultValue={brand[key]}
              name={key}
              type={key === 'sender' ? 'email' : key === 'color' ? 'color' : 'text'}
            />
          </label>
        ))}
        <button disabled={busy}>Salvar alterações</button>
      </form>
      <section className="hub-panel p-4 space-y-4">
        <h2>Equipe de {brand.name}</h2>
        <p>
          Use uma conta verificada da organização. Somente o proprietário aprova campanhas e altera
          permissões. A troca de perfil vale na próxima consulta.
        </p>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void act({ op: 'grant', ...Object.fromEntries(new FormData(e.currentTarget)) });
          }}
        >
          <label>
            E-mail do membro
            <input required name="email" type="email" />
          </label>
          <label>
            Perfil de acesso
            <HubSelect name="role" defaultValue="analyst" aria-label="Perfil de acesso">
              {Object.entries(roles).map(([id, label]) => (
                <option value={id} key={id}>
                  {label}
                </option>
              ))}
            </HubSelect>
          </label>
          <button disabled={busy}>Conceder ou atualizar acesso</button>
        </form>
        {Object.entries(brand.access || {}).map(([uid, row]) => {
          const grant = row as { email: string; role: keyof typeof roles };
          return (
            <div className="flex flex-wrap items-center gap-2" key={uid}>
              <span className="mr-auto">
                {grant.email} · {roles[grant.role]}
              </span>
              {revoke === uid ? (
                <>
                  <button disabled={busy} onClick={() => act({ op: 'revoke', target: uid })}>
                    Confirmar revogação
                  </button>
                  <button onClick={() => pick('')}>Cancelar</button>
                </>
              ) : (
                <button onClick={() => pick(uid)}>Revogar</button>
              )}
            </div>
          );
        })}
      </section>
      <p role="status">{note}</p>
    </div>
  );
}
