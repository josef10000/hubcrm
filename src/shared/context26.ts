import { createContext, useContext } from 'react';
export type Kind26 = 'product' | 'client' | 'campaign' | 'agent';
export type Context26 = {
  agentDetails?: boolean;
  productId: string;
  setProductId: (id: string) => void;
  inspect: (kind?: Kind26, id?: string) => void;
};
export const WorkContext = createContext<Context26>({
  productId: '',
  setProductId: () => {},
  inspect: () => {},
});
export const useProductContext = () => useContext(WorkContext);
