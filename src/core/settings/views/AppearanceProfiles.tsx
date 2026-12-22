import { moveToTrash } from '@/shared/growth/recoveryClient';
import { useEffect, useState } from 'react';
import { addDoc, collection, onSnapshot } from 'firebase/firestore';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@auth';
import { db } from '@/lib/firebase';
import { useUI } from '@/contexts/UIContext';
import { parseAppearance } from '@/contexts/useAppearance';

type Profile = {id:string;name:string;style:string};
export function AppearanceProfiles({ colors }: {colors: string[]}) {
  const { user,userProfile } = useAuth();
  const uid = user?.uid;
  const { themeColor, atmosphere, glassLevel, density, style, setStyle, setThemeColor, setAtmosphere, setGlassLevel, setDensity } = useUI();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [local,setLocal]=useState<Profile[]>([]);
  const [name, setName] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving,setSaving] = useState(false);
  useEffect(() => {
    setProfiles([]);
    setLocal([]);
    setFeedback('');
    try {
      const saved=JSON.parse(localStorage.getItem('hubcrm-profiles-'+uid) || '[]');
      if (Array.isArray(saved)) setLocal(saved.filter(p=>typeof p?.name==='string'&&typeof p?.style==='string'&&typeof p?.id==='string'));
    } catch {setFeedback('Não foi possível recuperar os perfis locais.');}
    if (!uid) return;
    return onSnapshot(collection(db,'appearanceProfiles',uid,'profiles'), snap => {
      setProfiles(snap.docs.map(item => ({...item.data(),id:item.id} as Profile)));
    }, () => setFeedback('Perfis indisponíveis. As opções locais continuam funcionando.'));
  }, [uid]);
  const storeLocal=(next:Profile[])=>{
    try {
      localStorage.setItem('hubcrm-profiles-'+uid,JSON.stringify(next));
      setLocal(next);setName('');setFeedback('Perfis atualizados somente neste navegador.');
    } catch {setFeedback('Sem espaço para perfis locais.');}
  };
  const snapshot=()=>({name:name.trim(), style:JSON.stringify({themeColor,atmosphere,glassLevel,density,style})});
  const save = async () => {
    if (!name.trim() || !uid || saving) return;
    setSaving(true);
    setFeedback('Salvando…');
    try {
      await addDoc(collection(db,'appearanceProfiles',uid,'profiles'),snapshot());
      setName('');
      setFeedback('Perfil salvo na sua conta.');
    } catch { setFeedback('Não foi possível salvar na conta. Confira a conexão e as permissões.'); }
    finally { setSaving(false); }
  };
  const apply = (profile: Profile) => {
    try {
      const data = JSON.parse(profile.style);
      if (!colors.includes(data.themeColor)) throw new Error();
      const restored = {...parseAppearance(data.style)};
      if (restored.schedule === 'solar' && !localStorage.getItem('hubcrm-solar')) restored.schedule = 'clock';
      setThemeColor(data.themeColor);
      setStyle(restored);
      if (['warm','ocean','neutral','aurora'].includes(data.atmosphere)) setAtmosphere(data.atmosphere);
      if (['subtle','balanced','defined'].includes(data.glassLevel)) setGlassLevel(data.glassLevel);
      if (['compact','comfortable','spacious'].includes(data.density)) setDensity(data.density);
      setFeedback('Perfil aplicado. Imagem e localização são locais ao dispositivo.');
    } catch {setFeedback('Este perfil não é compatível.');}
  };
  return <section className="space-y-3">
    <h4 className="font-semibold text-text-main">Perfis da minha conta</h4>
    <p className="text-xs text-text-muted">Guarde a combinação atual para usar em outros dispositivos. A imagem de fundo e a localização ficam neste navegador.</p>
    <div className="flex gap-2">
      <input aria-label="Nome do perfil visual" className="rounded-xl px-3 min-w-0 flex-1" placeholder="Ex. Trabalho" maxLength={40} value={name} onChange={e=>setName(e.target.value)}/>
      <button onClick={save} disabled={!uid||!name.trim()||saving} className="rounded-xl px-3 text-text-main bg-primary-500/20 disabled:opacity-50">Salvar perfil</button>
    </div>
    <button className="text-xs text-primary-400 disabled:text-text-muted" disabled={!name.trim()||!uid} onClick={()=>storeLocal([...local,{...snapshot(),id:crypto.randomUUID()}])}>Guardar somente neste dispositivo</button>
    {local.map(p=><div key={p.id} className="flex items-center gap-2">
      <button className="text-left break-all flex-1 text-text-main text-sm" onClick={()=>apply(p)}>{p.name} · local</button>
      <button aria-label={'Excluir perfil local '+p.name} onClick={()=>storeLocal(local.filter(item=>item.id!==p.id))}><Trash2 size={16}/></button>
    </div>)}
    {profiles.map(p=><div key={p.id} className="flex items-center gap-2"><button className="text-left break-all flex-1 text-text-main text-sm" onClick={()=>apply(p)}>{p.name}</button>
      <button aria-label={'Excluir perfil '+p.name} onClick={async()=>{if(uid && window.confirm('Excluir o perfil “'+p.name+'”?')) {
        try {await moveToTrash(userProfile?.orgId||uid,'appearance',p.id); setFeedback('Perfil enviado à lixeira.');}catch {setFeedback('Não foi possível excluir o perfil.');}
      }}}><Trash2 size={16}/></button></div>)}
    <p role="status" className="text-xs text-text-muted">{feedback}</p>
  </section>;
}
