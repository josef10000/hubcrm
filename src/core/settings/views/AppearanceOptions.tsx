import { useAuth } from '@auth';
import { useEffect, useState } from 'react';
import { useUI } from '@/contexts/UIContext';
import { appearanceOptions, defaultStyle, parseAppearance } from '@/contexts/useAppearance';
import { HubSelect } from '@/shared/components/HubSelect';
import { getThemePalette } from '@/shared/utils/themePalette';

const presets = [
  ['Obsidian','minimalist','neutral'], ['Solar','orange','warm'], ['Deep Ocean','blue','ocean'],
  ['Emerald','forest','aurora'], ['Titanium','prata-platinum','neutral'], ['Arctic','branco-elite','ocean'],
  ['Eclipse','preto-absoluto','warm'], ['Aurora','midnight','aurora'],
] as const;
export function Presets(){
  const {themeColor, setThemeColor,setAtmosphere, setStyle,setDensity,setGlassLevel} = useUI();
  return <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
    {presets.map(([name,color,atmosphere])=><button key={name} type="button" aria-pressed={themeColor === color} className="rounded-xl text-sm text-text-main p-2 text-left hover:bg-surface-glass"
      onClick={()=>{setThemeColor(color);setAtmosphere(atmosphere);setStyle(previous=>({...previous,background:name==='Aurora'?'motion':'gradient'}));}}>
      <span className="block h-9 mb-1 rounded-lg border border-text-muted/20" style={{background:'linear-gradient(125deg,'+getThemePalette(color).primaryHex+', '+(color==='branco-elite'?'#dbeafe':'#14141a')+')'}}/>
      {name}
    </button>)}
    <div className="col-span-full flex gap-2 flex-wrap text-xs mb-4">
      {(['Trabalho','Noite','Apresentação','Concentração'] as const).map(label=>
        <button type="button" key={label} className="px-3 py-2.5 rounded-lg bg-surface-glass text-text-main" onClick={()=>{
          setThemeColor(({Trabalho:'blue',Noite:'midnight',Apresentação:'branco-elite',Concentração:'minimalist'})[label]);
          setAtmosphere(label==='Trabalho'?'ocean':'neutral');
          setGlassLevel(label==='Apresentação'?'defined':'balanced');
          setDensity(label==='Trabalho'?'compact':'comfortable');
          setStyle({...defaultStyle,motion:label==='Concentração'?'off':'soft',scale:label==='Apresentação'?'112%':'100%'});
        }}>{label}</button>)}
    </div>
  </section>;
}
const fields = {
  background:['Fundo','Gradiente','Textura','Animado','Imagem'],
  font:['Fonte'], scale:['Tamanho do texto'],spacing:['Espaçamento','Normal','Médio','Amplo'],
  corners:['Cantos','Discretos','Padrão','Redondos'],blur:['Desfoque','Suave','Médio','Intenso'],
  particles:['Partículas do tema','Desativadas','Discretas','Padrão'], lighting:['Iluminação de fundo','Desativada','Suave','Padrão'],
  motion:['Efeitos da interface','Completos','Suaves','Desativados'],
  dock:['Posição da dock','Centro','Esquerda','Direita'],size:['Tamanho da dock'],
  magnify:['Ampliação','Padrão','Desativada','Suave'], globe:['Terra','Realista','Operacional','Minimalista'],
  schedule:['Tema automático','Desativado','Horário','Ciclo solar'],
  day:['Tema diurno','Branco Elite','Laranja','Azul','Forest','Nordic'],
  night:['Tema noturno','Midnight','Preto absoluto','Minimalista','Forest','Roxo'],
};
export function AppearanceOptions({appearance=false}:{appearance?:boolean}={}){
  const {user} = useAuth();
  const {style,setStyle} = useUI();
  const [notice,setNotice] = useState('');
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const [city,setCity] = useState(!!localStorage.getItem('hubcrm-solar'));
  const locate = () => {
    if (!navigator.geolocation) return setNotice('Localização indisponível.');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      localStorage.setItem('hubcrm-solar', [coords.latitude.toFixed(1), coords.longitude.toFixed(1)].join(','));
      setCity(true);
      setNotice('Ciclo solar aproximado atualizado.');
      setStyle(prev=>({...prev,schedule:'solar'}));
    },()=>setNotice('Sem localização. Usando horários manuais.'),{timeout:10000});
  };
  async function photo(file?:File) {
    if (!file) return;
    try {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>8000000) throw Error();
      const image=await createImageBitmap(file);
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,1600/Math.max(image.width,image.height));
      canvas.width=image.width*scale; canvas.height=image.height*scale;
      canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);
      image.close();
      const url=canvas.toDataURL('image/jpeg',.75);
      localStorage.setItem('hubcrm-wallpaper-'+user?.uid,url);
      window.dispatchEvent(new Event('hub-wallpaper'));
      setNotice('Imagem salva neste navegador.');
    } catch {setNotice('Use um JPG, PNG ou WebP de até 8 MB e verifique o espaço disponível.');}
  }
  return <section className="space-y-3">
    <h4 className="font-semibold text-text-main">Ajustes de exibição</h4>
    <p className="text-xs text-text-muted">Abra apenas o grupo que deseja ajustar. As escolhas ficam salvas neste dispositivo.</p>
    {[
      {name:'Leitura e movimento', keys:['font','scale','spacing','motion']},
      {name:'Fundo, vidro e Terra', keys:['background','lighting','particles','corners','blur','globe']},
      {name:'Dock',keys:['dock','size','magnify']},{name:'Tema automático',keys:['schedule','day','night']},
    ].filter(g=>appearance===['Fundo, vidro e Terra','Tema automático'].includes(g.name)).map(group=><details key={group.name} className="rounded-xl border border-text-muted/15 px-3 py-2">
      <summary className="cursor-pointer py-1 text-sm font-medium text-text-main">{group.name}</summary>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
      {(group.keys as (keyof typeof fields)[]).map(key=>{
        if ((key==='day'||key==='night') && style.schedule==='manual') return null;
        const [label,...names]=fields[key];
        return <div key={key} className="min-w-0 text-xs text-text-muted">
          <span className="block mb-1">{label}</span>
          <HubSelect aria-label={label} value={style[key]} className="w-full rounded-xl px-3 py-2 text-text-main border border-text-muted/20"
            onChange={e=>setStyle(parseAppearance({...style,[key]:e.target.value}))}>
            {appearanceOptions[key].map((value,i)=><option key={value} value={value}>{names[i]||value}</option>)}
          </HubSelect>
        </div>;
      })}
      </div>
    </details>)}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {appearance&&style.schedule!=='manual' && (style.schedule==='clock'||!city) && (['sunrise','sunset'] as const).map(k=><label key={k} className="text-xs">{k==='sunrise'?'Início do dia':'Início da noite'}
        <input type="time" className="block px-3 rounded-lg" value={style[k]} onChange={e=>setStyle(parseAppearance({...style,[k]:e.target.value}))}/></label>)}
    </div>
    <p className="text-xs text-text-muted">{reducedMotion ? 'Seu dispositivo solicita redução de movimento. As animações CSS da interface acompanham essa preferência.' : 'A interface também respeita a preferência de redução de movimento do dispositivo.'}</p>
    {appearance&&style.schedule==='solar' && <div className="text-xs text-text-muted">A posição aproximada fica neste dispositivo. Sem ela, valem os horários manuais.
      <button className="block text-primary-400 py-2" onClick={locate}>{city?'Atualizar localização':'Usar localização'}</button>
      {city&&<button onClick={()=>{localStorage.removeItem('hubcrm-solar');setCity(false);setStyle({...style,schedule:'clock'});setNotice('Localização apagada.');}}>Apagar localização</button>}</div>}
    {appearance&&style.background==='photo'&&<div className="text-xs space-y-2">
      <input type="file" aria-label="Imagem local de fundo" accept="image/jpeg,image/webp,image/png" className="max-w-full" onChange={e=>photo(e.target.files?.[0])}/>
      <button className="block" onClick={()=>{localStorage.removeItem('hubcrm-wallpaper-'+user?.uid);window.dispatchEvent(new Event('hub-wallpaper'));setNotice('Imagem local removida.');}}>Remover imagem local</button>
    </div>}
    <p role="status" className="text-xs text-text-muted">{notice}</p>
  </section>;
}
