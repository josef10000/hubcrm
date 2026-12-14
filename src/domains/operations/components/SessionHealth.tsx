import {useSyncExternalStore} from 'react';
import {Link} from 'react-router-dom';
import {readHealth,subscribeHealth} from '@/shared/sessionHealth';
export function SessionHealth({masked}:{masked:boolean}){
 const health=useSyncExternalStore(subscribeHealth,readHealth);
 const timing=(value:number)=>masked?'****':value?value+' ms':'Sem amostra';
 return <details className="hub-panel my-4 p-4">
  <summary className="cursor-pointer font-semibold">Este navegador · {health.online?'Com rede':'Sem rede'}</summary>
  <dl className="my-3 grid gap-2 text-sm sm:grid-cols-3">
    <div><dt>Erros não tratados</dt><dd>{masked?'****':health.errors+health.rejections}</dd></div>
    <div><dt>Maior conteúdo carregado (LCP)</dt><dd>{timing(health.lcpMs)}</dd></div>
    <div><dt>Evento de interação mais lento</dt><dd>{timing(health.longestInteractionMs)}</dd></div>
  </dl>
  <p className="text-xs text-text-muted">Medição local desde a abertura da página. O navegador pode omitir eventos curtos. A maior duração isolada não equivale ao INP.</p>
  <Link className="mt-3 inline-block text-sm text-primary-400" to="/recovery">Lixeira e recuperação →</Link>
 </details>
}
