import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

const MAX_JAVASCRIPT_CHUNK_BYTES = 800_000;
const MAX_STARTUP_GZIP_BYTES = 465_000;
const MAX_CANVAS_ENTRY_GZIP_BYTES = 15_000;

export function bundleBudget(): Plugin {
  return {
    name: 'hub-bundle-budget',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const chunks = Object.values(bundle).filter(output => output.type === 'chunk');

        function staticFiles(entry: string) {
          const files = new Set<string>();
          const visit = (name: string) => {
            const file = bundle[name];
            if (!file || files.has(name)) return;
            files.add(name);
            if (file.type === 'chunk') {
              for (const dependency of file.imports) visit(dependency);
              for (const stylesheet of file.viteMetadata?.importedCss ?? []) visit(stylesheet);
            }
          };
          visit(entry);
          return files;
        }

        function gzipBytes(files: Iterable<string>) {
          let bytes = 0;
          for (const name of files) {
            const file = bundle[name];
            bytes += gzipSync(file.type === 'chunk' ? file.code : file.source).byteLength;
          }
          return bytes;
        }

        // Both HTML entry points end in /index.html. Rollup does not guarantee their order.
        const html = chunks.filter(chunk => chunk.isEntry && chunk.facadeModuleId?.endsWith('/index.html'));
        const entry = html.find(chunk => chunk.name === 'index');
        const tv = html.find(chunk => chunk.name === 'world');
        const workspace = chunks.find(chunk => chunk.moduleIds.some(id => id.endsWith('/src/App.tsx')));
        const canvas = chunks.find(chunk => chunk.facadeModuleId?.endsWith('/CanvasEditorView.tsx'));
        if (!entry || !tv || !canvas || !workspace) {
          return this.error('Os pontos de entrada da aplicação, da TV e do Canvas são necessários para medir os bundles.');
        }

        const login = staticFiles(entry.fileName);
        const television = staticFiles(tv.fileName);
        const tvBytes = gzipBytes(television);
        // The Canvas is only mounted after authentication. Keep its marginal
        // budget independent of the shared application and keep both limits.
        const startupFiles = new Set([...login, ...staticFiles(workspace.fileName)]);
        const startupBytes = gzipBytes(startupFiles);
        const canvasBytes = gzipBytes([...staticFiles(canvas.fileName)].filter(name => !startupFiles.has(name)));
        const officeEngine = chunks.filter(chunk => chunk.fileName.includes('office-phaser-engine'));
        const oversized = chunks.filter(chunk => !officeEngine.includes(chunk) && Buffer.byteLength(chunk.code) > MAX_JAVASCRIPT_CHUNK_BYTES);
        const officeFailures = officeEngine.flatMap(chunk => [
          ...(startupFiles.has(chunk.fileName) || television.has(chunk.fileName) ? ['O motor do Office deve carregar sob demanda.'] : []),
          ...(Buffer.byteLength(chunk.code) > 1_600_000 ? ['Motor do Office ultrapassou 1600000 B de JavaScript.'] : []),
          ...(gzipSync(chunk.code).byteLength > 400_000 ? ['Motor do Office ultrapassou 400000 B gzip.'] : []),
        ]);

        this.info(`Hub City TV: ${tvBytes} B gzip. Acesso: ${gzipBytes(login)} B gzip. Inicialização autenticada: ${startupBytes} B gzip. Entrada do Canvas: ${canvasBytes} B gzip além da inicialização.`);

        const failures = [
          ...officeFailures,
          ...(tvBytes > 350000 ? ['Hub City TV ultrapassou 350000 B gzip.'] : []),
          ...(startupFiles.has(tv.fileName) ? ['A TV deve carregar separadamente do Hub.'] : []),
          ...(gzipBytes(login) > 350000 ? ['Acesso ultrapassou 350000 B gzip.'] : []),
          ...oversized.map(chunk => `${chunk.fileName} ultrapassou ${MAX_JAVASCRIPT_CHUNK_BYTES} B de JavaScript.`),
          ...(startupBytes > MAX_STARTUP_GZIP_BYTES ? [`Inicialização ultrapassou ${MAX_STARTUP_GZIP_BYTES} B gzip.`] : []),
          ...(canvasBytes > MAX_CANVAS_ENTRY_GZIP_BYTES ? [`Entrada do Canvas ultrapassou ${MAX_CANVAS_ENTRY_GZIP_BYTES} B gzip.`] : []),
        ];
        if (failures.length) this.error(failures.join('\n'));
      },
    },
  };
}
