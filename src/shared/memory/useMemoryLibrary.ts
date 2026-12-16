import { useMemo, useSyncExternalStore } from "react";
import { librarySchema, storageKey, type Memory, type Scope } from "./library";
import { useHubPrivacy } from "@/shared/hooks/useHubPrivacy";

const changed = "hub:memory:change";
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changed, notify);
  };
}
export function useMemoryLibrary(scope: Scope) {
  const privateTab = useHubPrivacy();
  const storedPrivacy = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem("hubcrm-privacy-mode:" + scope.userId) === "enabled";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const privacy = privateTab || storedPrivacy;
  const key = storageKey(scope);
  const enabled = !!scope.orgId && scope.orgId !== "pending" && !!scope.userId && !privacy;
  const read = () => {
    try {
      return enabled ? (localStorage.getItem(key) ?? "[]") : null;
    } catch {
      return null;
    }
  };
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const records = useMemo(() => {
    try {
      return (raw && librarySchema.parse(JSON.parse(raw))) || null;
    } catch {
      return null;
    }
  }, [raw]);
  function write(next: Memory[]) {
    if (!records || raw !== read()) throw Error("Sua biblioteca mudou. Atualize a página antes de salvar.");
    try {
      localStorage.setItem(key, JSON.stringify(librarySchema.parse(next)));
    } catch {
      throw Error("Falha ao salvar. Confira o espaço disponível e o limite de registros.");
    }
    window.dispatchEvent(new Event(changed));
  }
  return { records, write, privacy };
}
