import { useState } from 'react';
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import { useAuth } from '@auth';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';

export function ProfilePreferences() {
  const masked = useHubPrivacy();
  const { user, userProfile } = useAuth();
  const [name, setName] = useState(userProfile?.displayName || '');
  const [photo, setPhoto] = useState(userProfile?.photoURL || '');
  const [busy, setBusy] = useState(false);
  const dirty = name !== (userProfile?.displayName || '') || photo !== (userProfile?.photoURL || '');
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8000000) throw Error();
      const image = await createImageBitmap(file);
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 160;
      canvas
        .getContext('2d')!
        .drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 160, 160);
      image.close();
      setPhoto(canvas.toDataURL('image/jpeg', 0.85));
    } catch {
      toast.error('Escolha um JPG, PNG ou WebP de até 8 MB.');
    } finally {
      setBusy(false);
    }
  }
  if(masked)return <p className="hub-panel p-4 text-sm">Dados do perfil ocultos pelo modo privacidade.</p>;
  return (
    <form
      className="hub-panel p-5 space-y-4 max-w-2xl"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!user || !name.trim()) return;
        setBusy(true);
        try {
          await updateDoc(doc(db, 'profiles', user.uid), { displayName: name.trim(), photoURL: photo });
          setName(name.trim());
          toast.success('Perfil atualizado.');
        } catch {
          toast.error('Não foi possível atualizar o perfil.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 className="font-semibold">Seu perfil</h3>
      <div className="flex gap-4 items-center flex-wrap">
        {photo && <img src={photo} alt="Foto de perfil" className="size-16 rounded-full object-cover" />}
        <label className="text-sm min-w-0 rounded-xl bg-primary-500/10 p-3 text-primary-400 cursor-pointer focus-within:ring-2">
          Alterar foto
          <input
            className="sr-only"
            type="file"
            disabled={busy}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => choose(e.target.files?.[0])}
          />
        </label>
      </div>
      <label className="block text-sm">
        Nome de exibição
        <input
          className="w-full mt-2 rounded-xl border border-text-muted/20 bg-transparent p-3"
          value={name}
          required
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <p className="text-sm break-all text-text-muted">{user?.email}</p>
      {dirty && (
        <p role="status" className="text-amber-400 text-xs">
          Alterações ainda não salvas{' '}
          <button
            className="text-primary-400 ml-3"
            type="button"
            onClick={() => {
              setName(userProfile?.displayName || '');
              setPhoto(userProfile?.photoURL || '');
            }}
          >
            Descartar
          </button>
        </p>
      )}
      <button
        className="rounded-xl py-2 px-4 bg-primary-500/15 text-primary-400 disabled:opacity-50"
        disabled={!dirty || busy || !name.trim()}
      >
        Salvar perfil
      </button>
    </form>
  );
}
