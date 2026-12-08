import { describe, expect, it, vi } from 'vitest';
import { getDocsFromServer, type QuerySnapshot } from 'firebase/firestore';
import { readFinanceBackup, restoreFinanceBackup } from './financeBackup';

vi.mock('@/lib/firebase', () => ({ db: null }));
vi.mock('firebase/firestore', async importOriginal => ({
  ...await importOriginal<typeof import('firebase/firestore')>(),
  collection: vi.fn(),
  getDocsFromServer: vi.fn(),
}));

describe('importação de backups pessoais', () => {
  it('restores wallet models, issuer identity, appearance and the remapped payment account', async () => {
    const backup = readFinanceBackup(JSON.stringify({format:'hub-personal-finance',version:1,collections:{
      accounts:[{id:'original-account',name:'Conta Nu',bank:'Nubank',bankPreset:'nubank',accountProductId:'nubank-digital',
        accountType:'digital',initialBalanceCents:10000,color:'#820ad1',style:'solid'}],
      cards:[{id:'original-card',name:'Inter de uso diário',bank:'Inter',bankPreset:'inter',cardModelId:'inter-prime',
        brand:'mastercard',lastDigits:'1234',bankAccountId:'original-account',limitCents:500000,closingDay:10,dueDay:20,
        color:'#373737',style:'solid'}],
    }}));
    expect(backup.records.accounts[0].accountProductId).toBe('nubank-digital');
    expect(backup.records.cards[0].cardModelId).toBe('inter-prime');
    const saveAccount = vi.fn().mockResolvedValue('restored-account');
    const saveCard = vi.fn().mockResolvedValue('restored-card');
    const finance = {accounts:[],cards:[],entries:[],saveAccount,saveCard} as unknown as Parameters<typeof restoreFinanceBackup>[2];
    const status = await restoreFinanceBackup('owner',backup,finance);
    expect(status).toMatchObject({verified:2,rejected:[]});
    expect(saveAccount).toHaveBeenCalledWith(expect.objectContaining({bankPreset:'nubank',accountProductId:'nubank-digital',color:'#820ad1'}),undefined,'backup-Hub-original-account');
    expect(saveCard).toHaveBeenCalledWith(expect.objectContaining({bankPreset:'inter',cardModelId:'inter-prime',color:'#373737',bankAccountId:'restored-account'}),undefined,'backup-Hub-original-card');
  });

  it('preserves a recurrence already stored under its original backup ID', async () => {
    const backup = readFinanceBackup(JSON.stringify({ format: 'hub-personal-finance', version: 1, collections: {
      recurrences: [{ id: 'original-recurrence', description: 'Conta mensal' }],
    } }));
    vi.mocked(getDocsFromServer).mockResolvedValueOnce({ docs: [{ id: 'original-recurrence' }] } as QuerySnapshot);
    const saveRecurrence = vi.fn();
    const finance = { accounts: [], cards: [], entries: [], saveRecurrence } as unknown as Parameters<typeof restoreFinanceBackup>[2];

    const status = await restoreFinanceBackup('owner', backup, finance);

    expect(status).toMatchObject({ verified: 0, untouched: 1, rejected: [] });
    expect(saveRecurrence).not.toHaveBeenCalled();
  });

  it('mantém apenas os campos financeiros compatíveis antes da confirmação', () => {
    const backup = readFinanceBackup(JSON.stringify({
      format: 'hub-personal-finance', version: 1, collections: {
        accounts: [{ id: 'account', name: 'Conta de teste', bank: 'Banco teste', initialBalanceCents: 1000, secret: 'ignorar' }],
        cards: [{ id: 'card', name: 'Cartão teste', lastDigits: '1111222233334444', cc: 'ignorar' }],
      },
    }));
    expect(backup.source).toBe('Hub');
    expect(backup.records.accounts[0]).not.toHaveProperty('secret');
    expect(backup.records.cards[0]).toMatchObject({ id: 'card', name: 'Cartão teste', lastDigits: '' });
    expect(backup.records.cards[0]).not.toHaveProperty('cc');
  });

  it('preserves investment identity, quote and estimated cost flags in a backup', () => {
    const backup = readFinanceBackup(JSON.stringify({ format: 'hub-personal-finance', version: 1, collections: {
      assets: [{ id: 'investment', name: 'Petrobras', kind: 'investment', ticker: 'PETR4', quantity: 2,
        averageCostCents: 4000, costBasisEstimated: true, quotePriceCents: 4100,
        quoteChangePercent: 1, quoteUpdatedAt: '2026-11-30T12:00:00.000Z', secret: 'drop' }],
    } }));
    expect(backup.records.assets[0]).toMatchObject({ ticker: 'PETR4', quantity: 2, costBasisEstimated: true, quotePriceCents: 4100 });
    expect(backup.records.assets[0]).not.toHaveProperty('secret');
  });

  it('converte centavos, campos vinculados e provisões do FamíliaFin', () => {
    const backup = readFinanceBackup(JSON.stringify({
      exportedAt: '2026-11-26T10:25:18.000Z',
      bankAccounts: [{ id: 'b1', name: 'Conta', bankCode: 'simulado', initialBalance: 54.67, pixKey: 'ignorar' }],
      creditCards: [],
      transactions: [{ id: 't1', amount: 9.12, type: 'expense', description: 'Farmácia', date: '2026-11-24', bankAccountId: 'b1' }],
      categoryBudgets: [{ id: 'p1', categoryName: 'Saúde', budgetLimit: 400 }],
      family: { annualProvisions: [{ id: 'p2', title: 'IPVA', targetAmount: 765.32, savedAmount: 270, dueMonth: 5, paidYear: 2025 }] },
    }));
    expect(backup.source).toBe('FamíliaFin');
    expect(backup.records.accounts[0]).toMatchObject({ initialBalanceCents: 5467 });
    expect(backup.records.accounts[0]).not.toHaveProperty('pixKey');
    expect(backup.records.entries[0]).toMatchObject({ amountCents: 912, kind: 'expense', bankAccountId: 'b1' });
    expect(backup.records.planning).toEqual([
      { id: 'p1', kind: 'budget', name: 'Saúde', amountCents: 40000, month: '2026-11' },
      { id: 'p2', kind: 'provision', name: 'IPVA', amountCents: 76532, savedCents: 27000, date: '2026-05-01', paid: false },
    ]);
  });
});
