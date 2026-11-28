import { db } from '@/lib/firebase';
import { 
  collection, doc, setDoc,
  Timestamp, updateDoc
} from 'firebase/firestore';
import { Proposal, ProposalItem } from '../entities/proposal.entity';

const COLLECTION = 'proposals';

export interface PublicProposal {
  id: string;
  title: string;
  leadName: string;
  description?: string;
  status: 'sent' | 'viewed' | 'approved';
  items: ProposalItem[];
  checkoutUrl?: string | null;
}

export const proposalService = {
  async create(data: Omit<Proposal, 'id' | 'createdAt'>): Promise<string> {
    const newDoc = doc(collection(db, COLLECTION));
    const proposal: Proposal = {
      ...data,
      id: newDoc.id,
      createdAt: new Timestamp(Math.floor(Date.now() / 1000), 0)
    };

    await setDoc(newDoc, proposal);
    return newDoc.id;
  },

  async getById(id: string): Promise<PublicProposal | null> {
    const response = await fetch(`/api/public_proposal?id=${encodeURIComponent(id)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Não foi possível carregar a proposta');
    const result = await response.json() as { proposal?: PublicProposal };
    return result.proposal || null;
  },

  async markAsViewed(id: string) {
    const docRef = doc(db, COLLECTION, id);
    await updateDoc(docRef, {
      status: 'viewed',
      viewedAt: Timestamp.now()
    });
  },

  async approve(id: string, metadata: { ip: string, userAgent: string }, selectedItems: string[]) {
    const res = await fetch('/api/proposal_approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposalId: id,
        metadata,
        selectedItems
      })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Erro ao aprovar proposta no servidor');
    }

    return await res.json();
  }
};
