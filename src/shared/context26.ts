import { createContext, useContext } from 'react';
export type Kind26 = 'product' | 'client' | 'campaign' | 'agent';
export type Brand30 = {
  id: string;
  name: string;
  dna31?: Record<string,string>;
  niche?: string;
  sender?: string;
  domain?: string;
  color?: string;
  updatedAt?: number;
  goal?: number;
  productIds?: string[];
  revision30?: number;
};
export type Context26 = {
  brandId: string;
  brandProductIds: string[];
  brands: Brand30[];
  selectBrand: (id: string) => void;
  refreshBrands: () => Promise<void>;
  brandError: boolean;

  agentDetails?: boolean;
  productId: string;
  setProductId: (id: string) => void;
  inspect: (kind?: Kind26, id?: string) => void;
};
export const WorkContext = createContext<Context26>({
  brandId: '',
  brandProductIds: [],
  brands: [],
  selectBrand: () => {},
  refreshBrands: async () => {},
  brandError: false,
  productId: '',
  setProductId: () => {},
  inspect: () => {},
});
export const useProductContext = () => useContext(WorkContext);
