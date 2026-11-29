import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

const MAX_JAVASCRIPT_CHUNK_BYTES = 800_000;
const MAX_STARTUP_GZIP_BYTES = 530_000;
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

        const entry = chunks.find(chunk => chunk.isEntry && chunk.facadeModuleId?.endsWith('/index.html'));
        const canvas = chunks.find(chunk => chunk.facadeModuleId?.endsWith('/CanvasEditorView.tsx'));
        if (!entry || !canvas) {
          return this.error('Os pontos de entrada da aplicação e do Canvas são necessários para medir os bundles.');
        }

        const startupFiles = staticFiles(entry.fileName);
        const startupBytes = gzipBytes(startupFiles);
        const canvasBytes = gzipBytes([...staticFiles(canvas.fileName)].filter(name => !startupFiles.has(name)));
        const oversized = chunks.filter(chunk => Buffer.byteLength(chunk.code) > MAX_JAVASCRIPT_CHUNK_BYTES);

        this.info(`Inicialização: ${startupBytes} B gzip. Entrada do Canvas: ${canvasBytes} B gzip além da inicialização.`);

        const failures = [
          ...oversized.map(chunk => `${chunk.fileName} ultrapassou ${MAX_JAVASCRIPT_CHUNK_BYTES} B de JavaScript.`),
          ...(startupBytes > MAX_STARTUP_GZIP_BYTES ? [`Inicialização ultrapassou ${MAX_STARTUP_GZIP_BYTES} B gzip.`] : []),
          ...(canvasBytes > MAX_CANVAS_ENTRY_GZIP_BYTES ? [`Entrada do Canvas ultrapassou ${MAX_CANVAS_ENTRY_GZIP_BYTES} B gzip.`] : []),
        ];
        if (failures.length) this.error(failures.join('\n'));
      },
    },
  };
}
