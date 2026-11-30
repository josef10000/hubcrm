export interface AIPrompt {
  id: string;
  name: string;
  content: string;
  createdAt: number;
}

export interface ProductionTemplate {
  id: string;
  niche: string;
  type: string;
  colors: string[];
  previewImageUrl?: string; // Opcional no início
  htmlContent: string;
  customVariables?: string[];
  createdAt: number;
  updatedAt?: number;
}

