import { describe, expect, it } from 'vitest';
import type { Transaction } from '@/types';
import { getFloorAgents, normalizeOfficeFloor, starterAgents, starterFloors } from './officeModel';
import {
  initialOfficeConfiguration, officeConfigurationFingerprint, officeStorageKey, readLocalOfficeConfiguration,
  readSharedOfficeConfiguration, sharedOfficePayload,
} from './officeConfiguration';
import { getOfficeFinanceMetrics } from './useOfficeEvents';

describe('Office configuration', () => {
  it('keeps the removal of all furniture after local and shared reloads', () => {
    const floors = [{ ...starterFloors[0], props: [] }];
    const config = { ...initialOfficeConfiguration, floors };
    const data = new Map([[officeStorageKey('owner'), JSON.stringify(config)]]);
    const storage = { getItem: (key: string) => data.get(key) ?? null } as Storage;

    expect(readLocalOfficeConfiguration(storage, 'owner').floors[0].props).toEqual([]);
    expect(readSharedOfficeConfiguration(sharedOfficePayload(config))?.floors[0].props).toEqual([]);
    expect(normalizeOfficeFloor({ ...floors[0], props: undefined }).props).not.toEqual([]);
  });

  it('does not send demonstration counters to another browser or echo reordered Firestore fields', () => {
    const config = {
      ...initialOfficeConfiguration,
      eventSettings: { ...initialOfficeConfiguration.eventSettings, simulatedCompleted: 17, completedDate: '2026-11-28' },
    };
    const payload = sharedOfficePayload(config);
    expect(payload.eventSettings).not.toHaveProperty('simulatedCompleted');
    expect(payload.agents[0]).not.toHaveProperty('status');
    expect(officeConfigurationFingerprint({ ...payload, operations: [
      { name: payload.operations[0].name, id: payload.operations[0].id, kind: 'general' },
    ] })).toBe(officeConfigurationFingerprint(payload));
  });
});

describe('Office preview', () => {
  it('moves meeting participants to one displayed floor and leaves their stations intact', () => {
    const agent = starterAgents[0];
    const meeting = { floorId: 'floor-meeting', areaId: 'room-meeting', participants: [agent.id], arrived: true };

    expect(getFloorAgents([agent], agent.floorId, meeting)).toEqual([]);
    expect(getFloorAgents([agent], meeting.floorId, meeting)).toEqual([agent]);
    expect(getFloorAgents([agent], agent.floorId, null)).toEqual([agent]);
  });

  it('derives the financial panel from actual transactions and preserves date-only values', () => {
    const day = '2026-11-28';
    const checkoutTransaction = {
      id: 'paid', date: new Date(2026, 10, 27, 10).getTime(), paymentDate: new Date(2026, 10, 28, 10).getTime(),
      description: 'Venda confirmada', categoryId: 'sales', type: 'INCOME', status: 'PAID', amount: 250,
    } satisfies Transaction;
    const pending = {
      ...checkoutTransaction, id: 'pending', paymentDate: undefined, date: day as unknown as number, status: 'PENDING', amount: 125,
    } satisfies Transaction;
    const expenses = { ...checkoutTransaction, id: 'expenses', type: 'EXPENSE', amount: 50 } satisfies Transaction;
    const cancelled = { ...checkoutTransaction, id: 'cancelled', status: 'CANCELLED', amount: 500 } satisfies Transaction;

    expect(getOfficeFinanceMetrics([checkoutTransaction, pending, expenses, cancelled], day)).toEqual({
      sales: 1, income: 250, generatedIncome: 375, pendingSales: 1, expenses: 50, adSpend: 0, result: 200,
    });
  });
});
