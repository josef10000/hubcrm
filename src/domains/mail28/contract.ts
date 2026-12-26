export type Item = { id: string; kind: string; name: string; updatedAt: number; [key: string]: any };
export type Ctx = {
  brand: Item;
  items: Item[];
  save: (data: { kind: string; name: string; id?: string; [key: string]: any }) => Promise<string>;
  batch: (rows: { kind: string; name: string; [key: string]: any }[]) => Promise<void>;
  remove: (id: string) => Promise<void>;
  go: (tab: string) => void;
  reload: () => Promise<void>;
  role: string;
};
