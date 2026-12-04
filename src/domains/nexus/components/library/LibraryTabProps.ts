import type { NexusBook, ReadingStatus } from '@store/useNexusStore';

export interface LibraryTabProps {
  librarySubTab: 'my' | 'shared' | 'community' | 'stats';
  setLibrarySubTab: (tab: 'my' | 'shared' | 'community' | 'stats') => void;
  librarySearchQuery: string;
  setLibrarySearchQuery: (query: string) => void;
  libraryPage: number;
  setLibraryPage: (page: number | ((p: number) => number)) => void;
  setViewingBookDetailsId: (id: string | null) => void;
  setIsAddBookLinkOpen: (open: boolean) => void;
  onEditBook?: (book: NexusBook) => void;
  setSharingBook: (book: NexusBook | null) => void;
  setIsShareModalOpen: (open: boolean) => void;
  communityBooks: NexusBook[];
  onAddCategory: () => void;
  onEditCategory: (cat: string) => void;
  onDeleteCategory: (cat: string) => void;
  confirm: (options: any) => Promise<boolean>;
  orgId: string | undefined;
  userUid: string;
}
