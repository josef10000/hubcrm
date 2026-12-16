import { describe, expect, it } from 'vitest';
import type { Transaction } from '@/types';
import { getFloorAgents, normalizeOfficeFloor, starterAgents, starterFloors } from './officeModel';
import {
  initialOfficeConfiguration, officeConfigurationFingerprint, officeStorageKey, readLocalOfficeConfiguration,
  readSharedOfficeConfiguration, sharedOfficePayload,
} from './officeConfiguration';
import { getOfficeFinanceMetrics } from './useOfficeEvents';

describe('Office configuration', () => {
  it('upgrades only the original floor and keeps moved or deleted furniture', () => {
    const floor = starterFloors[0];
    const centers = [[22,31],[75,31],[24,71],[74,71],[50,50]];
    const areas = floor.areas.slice(0,5).map((a,i) => ({...a, x:centers[i][0], y:centers[i][1]}));
    const props = floor.props?.map(p => p.kind === 'sofa' ? {...p,x:47,y:53} : {...p,x:11});
    const legacy = {...floor,areas,props};
    const upgraded = normalizeOfficeFloor(legacy);
    expect(upgraded.areas).toEqual(floor.areas);
    expect(upgraded.props?.find(p=>p.kind==='sofa')).toEqual(floor.props?.find(p=>p.kind==='sofa'));
    expect(upgraded.props?.find(p=>p.kind==='plant')?.x).toBe(11);
    expect(normalizeOfficeFloor({...legacy,props:[]}).props).toEqual([]);
    const custom = areas.map(a=>({...a,x:a.x+1}));
    expect(normalizeOfficeFloor({...legacy,areas:custom}).areas).toEqual(custom);
  });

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
      { name: payload.operations[0].name, gamesAdded: true, commonsAdded: true, id: payload.operations[0].id, kind: 'general' },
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
