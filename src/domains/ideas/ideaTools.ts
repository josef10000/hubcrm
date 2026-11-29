import type { IdeaRecord } from './ideasService';

export interface IdeaToolContext { ideas: IdeaRecord[] }
export interface IdeaWorkspaceTool {
  id: string;
  label: string;
  description: string;
  run: (context: IdeaToolContext) => void | Promise<void>;
}

// Registry local: funcionalidades dos módulos podem contribuir com ferramentas
// declarativas. Não executa código remoto nem carrega plugins arbitrários.
const tools: IdeaWorkspaceTool[] = [];
export function registerIdeaTool(tool: IdeaWorkspaceTool): () => void {
  if (tools.some(item => item.id === tool.id)) throw new Error(`Ferramenta já registrada: ${tool.id}`);
  tools.push(tool);
  return () => { const index = tools.findIndex(item => item.id === tool.id); if (index >= 0) tools.splice(index, 1); };
}
export function getIdeaTools(): IdeaWorkspaceTool[] { return [...tools]; }

function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
registerIdeaTool({ id: 'export-json', label: 'Exportar backup JSON', description: 'Baixar ideias, etiquetas e conexões.', run: ({ ideas }) => download('hub-banco-de-ideias.json', JSON.stringify(ideas, null, 2), 'application/json') });
registerIdeaTool({ id: 'export-markdown', label: 'Exportar em Markdown', description: 'Levar suas ideias para outras ferramentas.', run: ({ ideas }) => download('hub-banco-de-ideias.md', ideas.map(idea => `# ${idea.title}\n\n${idea.body}${idea.url ? `\n\nReferência: ${idea.url}` : ''}${idea.tags.length ? `\n\nEtiquetas: ${idea.tags.map(tag => `#${tag}`).join(' ')}` : ''}\n`).join('\n---\n\n'), 'text/markdown;charset=utf-8') });
