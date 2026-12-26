import { moveToTrash } from '@/shared/growth/recoveryClient';
import { StateCreator } from 'zustand';
import { collection, doc, setDoc, updateDoc, arrayUnion, runTransaction, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { WikiArticle, WikiComment } from '@/types';
import { CRMStoreState } from '../types';

export interface WikiSlice {
  wikiArticles: WikiArticle[];
  beginnerGuideArticleId: string;

  handleSaveWikiArticle: (articleData: Partial<WikiArticle>, silent?: boolean) => Promise<void>;
  handleDeleteWikiArticle: (articleId: string) => Promise<void>;
  handleToggleWikiStar: (articleId: string) => Promise<void>;
  handleAddWikiComment: (articleId: string, comment: Partial<WikiComment>) => Promise<void>;
  handleMarkWikiArticleAsRead: (articleId: string) => Promise<void>;
}

export const createWikiSlice: StateCreator<CRMStoreState, [], [], WikiSlice> = (set, get) => ({
  wikiArticles: [],
  beginnerGuideArticleId: '',

  handleSaveWikiArticle: async (articleData, silent) => {
    const orgId = get().effectiveOrgId;
    if (!orgId) {
      if(silent)return;
      toast.error('Aguarde o carregamento da organização.');
      throw Error('Missing organization');
    }
    try {
      const id = articleData.id || doc(collection(db, 'organizations', orgId, 'wikiArticles')).id;
      const ref = doc(db, 'organizations', orgId, 'wikiArticles', id);
      // Passive reads must never overwrite recent edits or change the revision timestamp.
      if (silent) {
        await updateDoc(ref, { viewCount: increment(1) });
        return;
      }
      await runTransaction(db, async (tx) => {
        const existing = articleData.id ? ((await tx.get(ref)).data() as WikiArticle | undefined) : undefined;
        if (articleData.id && (!existing || existing.updatedAt !== articleData.updatedAt))
          throw new Error('stale');
        const revisions = existing?.revisions?.slice(0, 5) ?? [];
        if (existing && (existing.title !== articleData.title || existing.content !== articleData.content)) {
          const { title, content, updatedAt, authorName } = existing;
          revisions.unshift({ title, content, updatedAt: updatedAt ?? 0, authorName: authorName ?? '' });
          while (revisions.length > 5 || new Blob([JSON.stringify(revisions)]).size > 360000) revisions.pop();
        }
        tx.set(
          ref,
          {
            ...articleData,
            id,
            revisions,
            stars: existing?.stars ?? [],
            viewCount: existing?.viewCount ?? 0,
            updatedAt: Date.now(),
            createdAt: existing?.createdAt || Date.now(),
          },
          { merge: true },
        );
      });
      toast.success('Documento salvo.');
    } catch (err) {
      if (silent) return;
      toast.error(
        err instanceof Error && err.message === 'stale'
          ? 'Este documento mudou. Copie seu texto e reabra o documento.'
          : 'Falha ao salvar o documento. Confira sua conexão e permissões.',
      );
      throw err;
    }
  },

  handleDeleteWikiArticle: async (articleId) => {
    const orgId = get().effectiveOrgId;
    if (!orgId) return;
    try {
      await moveToTrash(orgId, 'wikiArticles', articleId);
      toast.success('Artigo removido.');
    } catch (err) {
      console.error('[WikiSlice] Error deleting wiki:', err);
    }
  },

  handleToggleWikiStar: async (articleId) => {
    const orgId = get().effectiveOrgId;
    const userId = get().currentUserId;
    if (!orgId || !userId) return;

    const article = get().wikiArticles.find((a) => a.id === articleId);
    if (!article) return;

    const stars = article.stars || [];
    const isStarred = stars.includes(userId);
    const newStars = isStarred ? stars.filter((u) => u !== userId) : [...stars, userId];

    try {
      await setDoc(
        doc(db, 'organizations', orgId, 'wikiArticles', articleId),
        {
          stars: newStars,
        },
        { merge: true },
      );
    } catch (err) {
      console.error('[WikiSlice] Error toggling wiki star:', err);
    }
  },

  handleAddWikiComment: async (articleId, comment) => {
    const orgId = get().effectiveOrgId;
    if (!orgId) return;
    const commentId = doc(collection(db, 'organizations', orgId, 'wikiArticles', articleId, 'comments')).id;
    await setDoc(doc(db, 'organizations', orgId, 'wikiArticles', articleId, 'comments', commentId), {
      ...comment,
      id: commentId,
      createdAt: Date.now(),
    });
  },

  handleMarkWikiArticleAsRead: async (articleId) => {
    const userId = get().currentUserId;
    if (!userId) return;
    try {
      const profileRef = doc(db, 'profiles', userId);
      await updateDoc(profileRef, {
        viewedWikiArticles: arrayUnion(articleId),
      });
    } catch (err) {
      console.error('[WikiSlice] Error marking wiki as read:', err);
    }
  },
});
