import { useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { consumeOfficeRoomSync, getOfficeRoomSyncEventName } from '../officeRoomSync';
import { createOperationFloor, defaultEventSettings, ensureOperationAgents, MAIN_FLOOR_ID, MAIN_OPERATION_ID,
  makeRoomAgent, operationKinds, starterAgents, starterFloors, starterOperations } from './officeModel';
import { initialOfficeConfiguration, officeConfigurationFingerprint, officeStorageKey, readLocalOfficeConfiguration,
  readSharedOfficeConfiguration, sharedOfficePayload } from './officeConfiguration';
import type { OfficeAgent, OfficeEventSettings, OfficeFloor, OfficeOperation } from './officeModel';

export function useOfficeConfiguration(orgId: string | null | undefined, uid: string | undefined) {
  const storageKey = officeStorageKey(uid);
  const [operations, setOperations] = useState<OfficeOperation[]>(starterOperations);
  const [activeOperationId, setActiveOperationId] = useState(MAIN_OPERATION_ID);
  const [floors, setFloors] = useState<OfficeFloor[]>(starterFloors);
  const [eventSettings, setEventSettings] = useState<OfficeEventSettings>(defaultEventSettings);
  const [activeFloorId, setActiveFloorId] = useState(MAIN_FLOOR_ID);
  const [agents, setAgents] = useState<OfficeAgent[]>(starterAgents);
  const [loadedKey, setLoadedKey] = useState<string>();
  const [officeSyncStatus, setOfficeSyncStatus] = useState<'connecting' | 'synced' | 'local' | 'error'>('connecting');
  const [serverScope, setServerScope] = useState<string>();
  const [eventLog, setEventLog] = useState<string[]>([]);
  const serverFingerprint = useRef<string>(undefined);
  const loaded = loadedKey === storageKey;
  const scope = uid && orgId ? `${uid}:${orgId}` : undefined;

  useEffect(() => {
    let data = initialOfficeConfiguration;
    try {
      data = readLocalOfficeConfiguration(window.localStorage, uid);
    } catch {
      // Reading the storage getter can fail in some browser privacy modes.
    }
    setOperations(data.operations);
    setFloors(data.floors);
    setAgents(data.agents);
    setEventSettings(data.eventSettings);
    setActiveOperationId(data.activeOperationId);
    setActiveFloorId(data.activeFloorId);
    setEventLog(data.activityLog);
    setLoadedKey(storageKey);
  }, [storageKey, uid]);

  const sharedOfficeConfig = useMemo(() => {
    const payload = sharedOfficePayload({ operations, floors, agents, eventSettings });
    return officeConfigurationFingerprint(payload);
  }, [operations, floors, agents, eventSettings]);

  useEffect(() => {
    if (!loaded) return;
    if (!scope || !orgId) {
      setOfficeSyncStatus('local');
      return;
    }

    const officeRef = doc(db, 'organizations', orgId, 'agent_office', 'config');
    serverFingerprint.current = undefined;
    setServerScope(undefined);
    setOfficeSyncStatus('connecting');
    return onSnapshot(officeRef, { includeMetadataChanges: true }, snapshot => {
      // A cached or pending snapshot cannot authorize an overwrite of shared data.
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;

      if (snapshot.exists()) {
        const raw = snapshot.data();
        const data = readSharedOfficeConfiguration(raw);
        if (!data) {
          setServerScope(undefined);
          setOfficeSyncStatus('error');
          return;
        }
        const fingerprint = officeConfigurationFingerprint(sharedOfficePayload(data));
        if (serverFingerprint.current !== fingerprint) {
          serverFingerprint.current = fingerprint;
          setOperations(data.operations);
          setFloors(data.floors);
          setAgents(data.agents);
          setEventSettings(current => ({
            ...data.eventSettings, simulatedCompleted: current.simulatedCompleted, completedDate: current.completedDate,
          }));
        }
      } else {
        serverFingerprint.current = undefined;
      }
      setServerScope(scope);
      setOfficeSyncStatus('synced');
    }, error => {
      console.warn('[Hub Office] Sincronização remota indisponível. A configuração local foi mantida.', error);
      setOfficeSyncStatus('local');
      setServerScope(undefined);
    });
  }, [loaded, orgId, scope]);

  useEffect(() => {
    if (!loaded || !scope || !orgId || serverScope !== scope || sharedOfficeConfig === serverFingerprint.current) return;
    let current = true;
    const timeout = window.setTimeout(() => {
      if (sharedOfficeConfig === serverFingerprint.current) return;
      const officeRef = doc(db, 'organizations', orgId, 'agent_office', 'config');
      const previousFingerprint = serverFingerprint.current;
      // Acknowledgment of this write should leave newer local edits intact.
      serverFingerprint.current = sharedOfficeConfig;
      void setDoc(officeRef, { ...JSON.parse(sharedOfficeConfig), updatedAt: serverTimestamp() }, {
        mergeFields: ['version', 'operations', 'floors', 'agents', 'eventSettings', 'updatedAt'],
      }).then(() => {
        if (current) setOfficeSyncStatus('synced');
      }).catch(error => {
        if (!current) return;
        if (serverFingerprint.current === sharedOfficeConfig) serverFingerprint.current = previousFingerprint;
        console.warn('[Hub Office] Não foi possível salvar a configuração compartilhada.', error);
        setOfficeSyncStatus('error');
      });
    }, 500);
    return () => {
      current = false;
      window.clearTimeout(timeout);
    };
  }, [loaded, scope, orgId, serverScope, sharedOfficeConfig]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ operations, activeOperationId, agents, floors, activeFloorId, eventSettings, activityLog: eventLog }));
    } catch {
      // Sync and preview remain available when browser storage is full or disabled.
    }
  }, [operations, activeOperationId, agents, floors, activeFloorId, eventSettings, eventLog, loaded, storageKey]);

  useEffect(() => {
    if (!loaded || !uid || (scope && !serverScope && officeSyncStatus === 'connecting')) return;
    const applyQueuedRooms = () => {
      const requests = consumeOfficeRoomSync(uid);
      if (!requests.length) return;
      const updatedOperations = operations.map(operation => ({ ...operation }));
      const updatedFloors = [...floors];
      const newAgents: OfficeAgent[] = [];
      let newestOperation: OfficeOperation | undefined;
      let newestFloor: OfficeFloor | undefined;
      for (const request of requests) {
        const existing = updatedOperations.find(operation => operation.kind === request.kind && operation.sourceId === request.sourceId);
        if (existing) {
          existing.name = request.name.slice(0, 36);
          continue;
        }
        const operation: OfficeOperation = { id: `operation-${request.kind}-${crypto.randomUUID()}`, name: request.name.slice(0, 36), kind: request.kind, sourceId: request.sourceId };
        const floor = createOperationFloor(operation.id, operation.name, 'Andar térreo', request.kind === 'product' ? 'stone' : 'sage');
        updatedOperations.push(operation); updatedFloors.push(floor); newestOperation = operation; newestFloor = floor;
        newAgents.push(makeRoomAgent(floor.areas[0], floor.id, operationKinds.find(item => item.id === request.kind)?.label ?? 'Equipe da operação', operation.name));
      }
      setOperations(updatedOperations);
      setFloors(updatedFloors);
      setAgents(current => ensureOperationAgents(updatedOperations, updatedFloors, [...current, ...newAgents]).map(agent => {
        const operation = updatedOperations.find(item => item.id === updatedFloors.find(floor => floor.id === agent.floorId)?.operationId);
        return operation?.sourceId ? { ...agent, task: `Acompanhar a operação de ${operation.name}` } : agent;
      }));
      if (newestOperation && newestFloor) { setActiveOperationId(newestOperation.id); setActiveFloorId(newestFloor.id); }
    };
    applyQueuedRooms();
    const eventName = getOfficeRoomSyncEventName();
    const onSync = () => applyQueuedRooms();
    const onStorage = (event: StorageEvent) => { if (event.key?.endsWith(`:${uid}`)) applyQueuedRooms(); };
    window.addEventListener(eventName, onSync);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener(eventName, onSync); window.removeEventListener('storage', onStorage); };
  }, [loaded, uid, floors, operations, scope, serverScope, officeSyncStatus]);

  return {
    operations, setOperations, floors, setFloors, agents, setAgents,
    activeOperationId, setActiveOperationId, activeFloorId, setActiveFloorId,
    eventSettings, setEventSettings, eventLog, setEventLog, loaded, officeSyncStatus,
  };
}
