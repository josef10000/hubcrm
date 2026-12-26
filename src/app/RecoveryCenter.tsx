import Recovery from "@/domains/command/recovery15/Recovery";
import {Link} from 'react-router-dom';
import {ArchiveRestore, Wallet, Lightbulb} from 'lucide-react';

export default function RecoveryCenter(){
  return <main className="mx-auto max-w-4xl space-y-6 px-5 py-8 text-text-main">
    <header className="space-y-2">
      <ArchiveRestore className="text-primary-400"/>
      <h1 className="text-2xl font-semibold">Lixeira e recuperação</h1>
      <p className="text-sm text-text-muted">Recupere os registros disponíveis. Ideias e finanças pessoais continuam nas lixeiras próprias.</p>
    </header>
    <Recovery/>
    <Link to="/audience" className="block text-primary-400">Restaurar marcas em Audiência → Arquivadas</Link>
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="hub-panel space-y-4 p-5">
        <Wallet className="text-primary-400"/>
        <h2 className="font-semibold">Financeiro pessoal</h2>
        <p className="text-sm text-text-muted">Em Ferramentas, abra Lixeira pessoal para bens, metas, regras e comprovantes. Para lançamentos, use a aba de atividade. Exclusões definitivas ficam fora dessa lista.</p>
        <Link className="block text-primary-400" to="/personal-finance?recover=activity">Restaurar lançamentos →</Link>
        <Link className="block text-primary-400" to="/personal-finance?recover=files">Exportar ou restaurar backup →</Link>
      </section>
      <section className="hub-panel space-y-4 p-5">
        <Lightbulb className="text-primary-400"/>
        <h2 className="font-semibold">Estúdio de Ideias</h2>
        <p className="text-sm text-text-muted">Recupere ideias da organização ou importe cópias de um arquivo JSON. Para retomar um rascunho local, reabra a edição no mesmo navegador.</p>
        <a className="block text-primary-400" href="/ideas-studio?recover=trash" target="_blank" rel="noopener noreferrer">Abrir lixeira e backups ↗</a>
      </section>
    </div>
  </main>
}
