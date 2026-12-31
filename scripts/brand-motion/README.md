# Aberturas Symples

Ferramentas de design separadas dos aplicativos. O Remotion calcula os movimentos em `timeline.mjs`. A composição `Symples` em `studio.jsx` amostra esses valores pelo quadro do vídeo e usa a mesma arte vetorial de `scene.mjs` que vai para a web.

Na pasta `scripts/brand-motion`, use Node 24 e `npm ci`.

- `npm run compile` gera `public/symples-motion.js` a partir de `runtime.mjs`, `scene.mjs` e das curvas. O compilador bloqueia dependências de terceiros no arquivo final e limita a 10 KiB com gzip.
- `npm run check` confere se o arquivo publicado corresponde à fonte.
- `npm run still -- out/frame.png --frame=15` renderiza um quadro de revisão.
- `npm run render` gera o vídeo de comparação em `out/Symples.mp4`. A cópia em `public/symples-motion.mp4` é acessível por link direto. Os aplicativos não a carregam.

O navegador executa os ciclos com SVG e CSS. A saída usa a Web Animations API com as dimensões reais da janela e da marca de destino. Ela começa quando a primeira tela está disponível e pode interromper qualquer quadro do ciclo. A duração do vídeo de comparação não interfere no tempo de abertura.

Depois de editar, atualize a versão do cache em `integrations/driveflin/music/sw.js` e execute `node --test integrations/driveflin/test-brand-motion.mjs` na raiz do repositório. Publique juntos o HTML e a política de conteúdo gerada para o mesmo script.
