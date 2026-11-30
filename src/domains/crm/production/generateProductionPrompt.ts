import type { Client } from '@/types';
import type { AIPrompt, ProductionTemplate } from '../components/productionTemplateTypes';
export interface PromptInput { selectedTemplate: ProductionTemplate | null; prompts: AIPrompt[]; selectedPromptId: string; clients: Client[]; selectedClientId: string; customAnswers: Record<string,string>; promptMode: 'full' | 'structural' | 'copy' }
export function generateProductionPrompt({ selectedTemplate, prompts, selectedPromptId, clients, selectedClientId, customAnswers, promptMode }: PromptInput) {
    if (!selectedTemplate) return '';

    const promptObj = prompts.find(p => p.id === selectedPromptId);
    if (!promptObj) return 'Por favor, selecione um prompt de IA no painel ao lado para gerar o conteúdo.';

    let prompt = promptObj.content;

    const client = clients.find(c => c.id === selectedClientId);
    const clientName = client?.name || customAnswers['{NOME_CLIENTE}'] || 'Cliente Exemplo';
    const whatsapp = client?.whatsapp || customAnswers['{WHATSAPP_CLIENTE}'] || 'Contato do cliente';
    const email = client?.email || customAnswers['{EMAIL_CLIENTE}'] || 'E-mail do cliente';
    const niche = client?.niche || customAnswers['{NICHO_CLIENTE}'] || selectedTemplate.niche;

    prompt = prompt
      .replace(/{CLIENT_NAME}/g, clientName)
      .replace(/{NOME_CLIENTE}/g, clientName)
      .replace(/{CLIENT_WHATSAPP}/g, whatsapp)
      .replace(/{WHATSAPP_CLIENTE}/g, whatsapp)
      .replace(/{CLIENT_EMAIL}/g, email)
      .replace(/{EMAIL_CLIENTE}/g, email)
      .replace(/{CLIENT_NICHO}/g, niche)
      .replace(/{NICHO_CLIENTE}/g, niche);

    if (selectedTemplate.customVariables) {
      selectedTemplate.customVariables.forEach(v => {
        const replacement = customAnswers[v] || `[Preencha ${v}]`;
        prompt = prompt.split(v).join(replacement);
      });
    }

    if (promptMode === 'structural') {
      prompt = `Apenas foque no design visual moderno, layout de componentes responsivos e código HTML/CSS limpo usando o seguinte template como referência de dados:\n\n${prompt}`;
    } else if (promptMode === 'copy') {
      prompt = `Apenas foque no copywriting de alta conversão, redação profissional para o nicho, chamadas de ação (CTAs) estratégicas e otimização SEO com base no seguinte escopo:\n\n${prompt}`;
    }

    return prompt;
}
