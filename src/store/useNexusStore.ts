import { moveToTrash } from '@/shared/growth/recoveryClient'
import { clean, mutateSpace, privateSpace, shareableBook } from './nexusPrivate';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { doc, onSnapshot, updateDoc, setDoc, collection, addDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Logger } from '@/lib/logger';
import { toast } from 'sonner';

export interface PersonalLink {
  trashedAt?: number;
  id: string;
  label: string;
  url: string;
  icon: string;
  folderId?: string;
}

export interface LinkFolder {
  id: string;
  label: string;
  icon: string;
  color: string;
}

export interface PersonalGoal {
  trashedAt?:number; due?:string;
  id: string;
  label: string;
  current: number;
  target: number;
  unit: string;
}

export interface NexusTask {
  trashedAt?:number; due?:string; priority?:boolean; completedAt?:number; bookId?:string; page?:number; noteId?:string;
  id: string;
  label: string;
  completed: boolean;
  createdAt: number;
}

export interface NoteFolder {
  id: string;
  name: string;
  parentId?: string; // Para subpastas
  isOpen?: boolean;
}

export interface NexusNote {
  bookId?:string; page?:number; trashedAt?:number; diary?:string;
  relations?:string[]; history?:{title:string;content:string;at:number}[];
  aiConsentAt?:number;

  id: string;
  title: string;
  content: string;
  color?: string;
  folderId?: string;
  updatedAt: number;
}

export interface ActivityLog {
  id: string;
  timestamp: number;
  type: 'reading' | 'note' | 'goal' | 'task';
  bookId?: string;
  pagesRead?: number;
  noteId?: string;
  folderId?: string;
}

export const DEFAULT_BOOK_CATEGORIES = [
  'Ficção',
  'Não-Ficção',
  'Filosofia',
  'Fantasia',
  'Ficção Científica',
  'Suspense & Thriller',
  'Terror',
  'História',
  'Biologia & Ciências',
  'Negócios & Finanças',
  'Tecnologia',
  'Autoajuda'
];

export type BookCategory = string;
export type ReadingStatus = 'reading' | 'finished' | 'want_to_read' | 'dropped';

export interface NexusBook {
  rating?:number; finishedAt?:number;
  id: string;
  title: string;
  author?: string;
  description?: string;
  category?: string;
  publishedAt?: string;
  pdfUrl?: string;
  coverUrl?: string;
  currentPage?: number;
  totalPages?: number;
  addedAt: number;
  ownerId?: string;
  isCommunity?: boolean;
  sharedBy?: { uid: string; name: string };
  originalBookId?: string;
  status?: ReadingStatus;
  isFavorite?: boolean;
  linkedNoteId?: string;
  format?: 'pdf' | 'kindle' | 'physical';
  /** Cor legada de livros já associados a trilhas antigas. */
  neonColor?: string;
}

export interface NexusData {
  discardedBooks?: NexusBook[];
  folders: LinkFolder[];
  links: PersonalLink[];
  goals: PersonalGoal[];
  tasks: NexusTask[];
  books: NexusBook[];
  noteFolders: NoteFolder[];
  bookCategories: string[];
}

interface NexusState extends NexusData {
  notes: NexusNote[];
  activityLogs: ActivityLog[];
  loading: boolean;
  initialized: boolean;
  error: string | null;
  bookAnimationMode: 'new' | 'fixed_3d' | 'zoom' | 'none' | 'parallax_2.5d' | 'realist_3d';
  setBookAnimationMode: (mode: 'new' | 'fixed_3d' | 'zoom' | 'none' | 'parallax_2.5d' | 'realist_3d') => void;
  
  // Actions
  init: (uid: string) => () => void;
  setFolders: (folders: LinkFolder[]) => Promise<void>;
  setLinks: (links: PersonalLink[]) => Promise<void>;
  setGoals: (goals: PersonalGoal[]) => Promise<void>;
  setTasks: (tasks: NexusTask[]) => Promise<void>;
  setBooks: (books: NexusBook[]) => Promise<void>;
  setNoteFolders: (folders: NoteFolder[]) => Promise<void>;
  setBookCategories: (categories: string[]) => Promise<void>;
  addBookCategory: (category: string) => Promise<void>;
  updateBookCategory: (oldCategory: string, newCategory: string) => Promise<void>;
  deleteBookCategory: (category: string) => Promise<void>;
  
  // Book specific actions
  toggleFavorite: (bookId: string) => Promise<void>;
  updateBookStatus: (bookId: string, status: ReadingStatus) => Promise<void>;
  updateReadingProgress: (bookId: string, page: number) => Promise<void>;
  addNote: (note: Omit<NexusNote, 'id'>) => Promise<string | null>;
  updateNote: (id: string, note: Partial<NexusNote>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  addNoteFolder: (folder: Omit<NoteFolder, 'id'>) => Promise<void>;
  updateNoteFolder: (id: string, folder: Partial<NoteFolder>) => Promise<void>;
  deleteNoteFolder: (id: string) => Promise<void>;
  
  // Analytics
  addActivityLog: (log: Omit<ActivityLog, 'id'>) => Promise<void>;
  
  // Livros
  shareBook: (book: NexusBook, targetUserId: string, targetUserName: string) => Promise<void>;
  publishToCommunity: (book: NexusBook, orgId: string) => Promise<void>;
  removeFromCommunity: (bookId: string, orgId: string) => Promise<void>;
  updateBookDetails: (bookId: string, details: Partial<NexusBook>) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
  addBook: (book: NexusBook) => Promise<void>;
  
  // Internal
  _updateFirestore: (newData: Partial<NexusData>) => Promise<void>;
  uid: string | null;
}

export const useNexusStore = create<NexusState>()(
  persist(
    (set, get) => ({
      folders: [],
      links: [],
      goals: [],
      tasks: [],
      notes: [],
      books: [],
      activityLogs: [],
      noteFolders: [],
      bookCategories: [],
      loading: true,
      initialized: false,
      error: null,
      uid: null,
      bookAnimationMode: 'new',
      setBookAnimationMode: (mode) => set({ bookAnimationMode: mode }),

  init: (uid: string) => {
    const initial = {folders:[],links:[],goals:[],tasks:[],notes:[],books:[],discardedBooks:[],noteFolders:[],activityLogs:[],bookCategories:DEFAULT_BOOK_CATEGORIES};
    set({ ...initial, uid, initialized:false, loading:true, error:null });
    const profileRef=privateSpace(uid);
    const fail=(err:unknown)=>{
      if(get().uid===uid)set({loading:false,error:'Não foi possível carregar o seu espaço. Confira a conexão.'});
      Logger.error('[Meu Espaço] Leitura indisponível',err);
    };
    const notesColRef = collection(db, 'profiles', uid, 'notes');
    const notesQuery = query(notesColRef, orderBy('updatedAt', 'desc'));
    
    const logsColRef = collection(db, 'profiles', uid, 'activity_logs');
    const logsQuery = query(logsColRef, orderBy('timestamp', 'desc'));
    
    const unsubProfile=onSnapshot(profileRef,snap=>{
      if(!snap.exists()){
        void mutateSpace(uid,()=>({})).catch(fail);
        return;
      }
      const data=snap.data();
      if(data.spaceVersion!==22){fail(Error('Versão inválida'));return;}
      set({
        folders:data.folders||[],links:data.links||[],goals:data.goals||[],tasks:data.tasks||[],
        books:data.books||[],discardedBooks:data.discardedBooks||[],noteFolders:data.noteFolders||[],
        bookCategories:data.bookCategories||DEFAULT_BOOK_CATEGORIES,
        loading:false,initialized:true,error:null,
      });
    },fail);

    // === Subscription 2: Notas (subcoleção privada) ===
    const unsubNotes = onSnapshot(notesQuery, (snap) => {
      const loadedNotes = snap.docs.map(d => ({
        ...d.data(),
        id: d.id
      } as NexusNote));
      set({ notes: loadedNotes });
    }, (err) => {
      fail(err);
    });

    const unsubLogs = onSnapshot(logsQuery, (snap) => {
      const loadedLogs = snap.docs.map(d => ({
        ...d.data(),
        id: d.id
      } as ActivityLog));
      set({ activityLogs: loadedLogs });
    }, (err) => {
      Logger.error("[NexusStore] Logs subscription error:", err);
    });

    // Retorna função de cleanup que limpa as subscriptions
    return () => {
      unsubProfile();
      unsubNotes();
      unsubLogs();
      if(get().uid===uid)set({...initial,uid:null,initialized:false,loading:true,error:null});
    };
  },

  _updateFirestore: async (newData: Partial<NexusData>) => {
    const {uid}=get();
    if(!uid) throw Error('Sessão encerrada');
    try{
      await updateDoc(privateSpace(uid),clean(newData));
    }catch(err){
      toast.error('Não foi possível salvar a alteração.');
      throw err;
    }
  },

  setFolders: async (folders) => {
    try {
      await get()._updateFirestore({ folders });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar pastas', err);
    }
  },
  setLinks: async (links) => {
    try {
      await get()._updateFirestore({ links });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar links', err);
    }
  },
  setGoals: async (goals) => {
    try {
      await get()._updateFirestore({ goals });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar metas', err);
    }
  },
  setTasks: async (tasks) => {
    try {
      await get()._updateFirestore({ tasks });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar tarefas', err);
    }
  },
  setBooks: async (books) => {
    try {
      await get()._updateFirestore({ books });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar livros', err);
    }
  },
  setNoteFolders: async (noteFolders) => {
    try {
      await get()._updateFirestore({ noteFolders });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar pastas de notas', err);
    }
  },
  setBookCategories: async (bookCategories) => {
    try {
      await get()._updateFirestore({ bookCategories });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao salvar categorias de livros', err);
    }
  },
  addBookCategory: async (category: string) => {
    const { bookCategories, _updateFirestore } = get();
    if (!bookCategories.includes(category)) {
      const newList = [...bookCategories, category];
      set({ bookCategories: newList });
      await _updateFirestore({ bookCategories: newList });
    }
  },

  updateBookCategory: async (oldCategory: string, newCategory: string) => {
    const { bookCategories, books, _updateFirestore } = get();
    
    // Atualiza a lista de categorias
    const newList = bookCategories.map(c => c === oldCategory ? newCategory : c);
    
    // Atualiza todos os livros que usam essa categoria
    const newBooks = books.map(b => b.category === oldCategory ? { ...b, category: newCategory } : b);
    
    set({ bookCategories: newList, books: newBooks });
    await _updateFirestore({ bookCategories: newList, books: newBooks });
  },

  deleteBookCategory: async (category: string) => {
    const { bookCategories, books, _updateFirestore } = get();
    
    // Remove da lista de categorias
    const newList = bookCategories.filter(c => c !== category);
    
    // Opcional: livros com essa categoria voltam para 'Geral' ou ficam sem categoria?
    // Vou colocar 'Outros' como fallback se for deletada
    const newBooks = books.map(b => b.category === category ? { ...b, category: 'Outros' } : b);
    
    set({ bookCategories: newList, books: newBooks });
    await _updateFirestore({ bookCategories: newList, books: newBooks });
  },

  // =============================================
  // BOOK ACTIONS
  // =============================================
  addBook: async (book: NexusBook) => {
    const uid=get().uid;
    if(!uid)throw Error('Sessão encerrada');
    await mutateSpace(uid,data=>({books:[clean(book),...(data.books||[]).filter(b=>b.id!==book.id)]}));
  },

  deleteBook: async (bookId) => {
    const uid=get().uid;
    if(!uid)return;
    await mutateSpace(uid,data=>{
      const book=data.books?.find(b=>b.id===bookId);
      if(!book)throw Error('Livro indisponível');
      return {books:data.books?.filter(b=>b.id!==bookId),discardedBooks:[book,...(data.discardedBooks||[])]};
    });
  },

  updateBookDetails: async (bookId,details) => {
    const uid=get().uid;
    if(!uid)return;
    await mutateSpace(uid,data=>({books:(data.books||[]).map(book=>book.id!==bookId?book:
      clean({...book,...details,...(details.status==='finished'&&book.status!=='finished'?{finishedAt:Date.now()}:{})}))}));
  },

  toggleFavorite: async (bookId: string) => {
    const { books, updateBookDetails } = get();
    const book = books.find(b => b.id === bookId);
    if (book) {
      await updateBookDetails(bookId, { isFavorite: !book.isFavorite });
    }
  },

  updateBookStatus: async (bookId: string, status: ReadingStatus) => {
    await get().updateBookDetails(bookId, { status });
  },

  updateReadingProgress: async (bookId: string, page: number) => {
    const { books, updateBookDetails, addActivityLog } = get();
    const book = books.find(b => b.id === bookId);
    if (book) {
      const oldPage = book.currentPage || 0;
      const nextPage = Math.max(0, Math.min(Math.floor(page), book.totalPages || Number.MAX_SAFE_INTEGER));
      if (nextPage === oldPage) return;
      const pagesRead = Math.max(0, nextPage - oldPage);
      
      const updates: Partial<NexusBook> = { 
        currentPage: nextPage
      };
      
      // Se terminou (chegou no total), muda para "finalizado"
      if (book.totalPages && nextPage >= book.totalPages) {
        updates.status = 'finished';
      } else if (nextPage > 0) {
        updates.status = 'reading';
      } else {
        updates.status = undefined;
      }

      await updateBookDetails(bookId, updates);

      // Registra apenas avanço real; o progresso pode ser corrigido a qualquer momento.
      if (pagesRead > 0) {
        await get().addActivityLog({
          type: 'reading',
          bookId,
          pagesRead,
          timestamp: Date.now()
        });
      }



    }
  },

  // =============================================
  // NOTAS — Operações via Subcoleção Firestore
  // =============================================
  addNote: async (noteData: Omit<NexusNote, 'id'> & { bookId?: string }) => {
    const { uid } = get();
    if (!uid) {
      Logger.error('[NexusStore] Falha ao criar nota: UID não encontrado');
      return null;
    }

    try {
      const notesColRef = collection(db, 'profiles', uid, 'notes');
      const data = {
        ...noteData,
        title: noteData.title || 'Sem título',
        folderId: noteData.folderId || '',
        updatedAt: Date.now()
      };
      
      // Remove o bookId do objeto que vai para a coleção de notas para não poluir o schema se não for desejado
      // ou mantenha se quiser que a nota saiba do livro. Vou manter para facilitar backlinks futuros.
      
      Logger.info('[NexusStore] Criando nova nota...', { folderId: data.folderId });
      
      const docRef = await addDoc(notesColRef, data);
      
      // Registra a atividade de criação de nota
      await get().addActivityLog({
        type: 'note',
        noteId: docRef.id,
        folderId: data.folderId,
        bookId: noteData.bookId,
        timestamp: Date.now()
      });

      Logger.info('[NexusStore] Nota criada com sucesso:', { id: docRef.id });
      return docRef.id;
    } catch (err) {
      Logger.error('[NexusStore] Falha ao criar nota no Firestore', err);
      return null;
    }
  },

  updateNote: async (noteId, data) => {
    const { uid } = get();
    if (!uid) return;

    try {
      const noteRef = doc(db, 'profiles', uid, 'notes', noteId);
      await updateDoc(noteRef, { ...data, updatedAt: Date.now() });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao atualizar nota', err);
    }
  },

  deleteNote: async (noteId) => {
    const { uid } = get();
    if (!uid) return;

    try {
      await moveToTrash(uid,'notes',noteId);
    } catch (err) {
      Logger.error('[NexusStore] Falha ao excluir nota', err);
    }
  },

  addNoteFolder: async (folderData) => {
    const { noteFolders, setNoteFolders } = get();
    const newFolder: NoteFolder = {
      ...folderData,
      id: crypto.randomUUID()
    };
    await setNoteFolders([...noteFolders, newFolder]);
  },

  updateNoteFolder: async (id, data) => {
    const { noteFolders, setNoteFolders } = get();
    const updated = noteFolders.map(f => f.id === id ? { ...f, ...data } : f);
    await setNoteFolders(updated);
  },

  deleteNoteFolder: async (id) => {
    const { noteFolders, setNoteFolders, notes, updateNote } = get();
    const updatedFolders = noteFolders.filter(f => f.id !== id);
    // Move notas da pasta excluída para a raiz
    for (const note of notes.filter(n => n.folderId === id)) {
      await updateNote(note.id, { folderId: '' });
    }
    await setNoteFolders(updatedFolders);
  },

  // =============================================
  // ANALYTICS & LOGS
  // =============================================
  addActivityLog: async (logData) => {
    const { uid } = get();
    if (!uid) return;

    try {
      const logsColRef = collection(db, 'profiles', uid, 'activity_logs');
      await addDoc(logsColRef, {
        ...logData,
        timestamp: Date.now()
      });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao registrar atividade', err);
    }
  },

  // =============================================
  // LIVROS — Com blindagem de erros
  // =============================================
  shareBook: async (book, targetUserId, targetUserName) => {
    const { uid } = get();
    if (!uid) return;

    try {
      await mutateSpace(targetUserId,data=>{
        const books=data.books||[];
        if (books.some(b=>(book.pdfUrl&&b.pdfUrl===book.pdfUrl)||b.originalBookId===book.id)) throw Error('Já compartilhado');
        const copy={...shareableBook(book),id:crypto.randomUUID(),sharedBy:{uid,name:targetUserName},originalBookId:book.id};
        return {books:[...books,copy]};
      });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao compartilhar livro', err);
      throw err; // Re-throw para o componente mostrar toast
    }
  },

  publishToCommunity: async (book, orgId) => {
    const { uid } = get();
    if (!uid) return;

    try {
      const communityRef = doc(db, 'organizations', orgId, 'communityBooks', book.id);
      await setDoc(communityRef, {
        ...shareableBook(book),
        ownerId: uid,
        isCommunity: true,
        addedAt: Date.now(),
        currentPage: 0
      });
    } catch (err) {
      Logger.error('[NexusStore] Falha ao publicar livro na comunidade', err);
      throw err;
    }
  },

  removeFromCommunity: async (bookId, orgId) => {
    try {
      const communityRef = doc(db, 'organizations', orgId, 'communityBooks', bookId);
      await deleteDoc(communityRef);
    } catch (err) {
      Logger.error('[NexusStore] Falha ao remover livro da comunidade', err);
      throw err;
    }
  },
}), {
  name: 'hubcrm-nexus-storage',
  version: 5, // v5: removido books do persist (vem do Firestore em tempo real)
  partialize: (state) => ({

    bookAnimationMode: state.bookAnimationMode
  }),
  merge: (persistedState: any, currentState) => ({
    ...currentState,
    bookCategories: DEFAULT_BOOK_CATEGORIES,
    bookAnimationMode: persistedState?.bookAnimationMode === 'legacy' ? 'zoom' : (persistedState?.bookAnimationMode || 'new')
  })
}));
