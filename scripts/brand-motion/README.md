# Animações Symples

Remotion é a ferramenta padrão para criar e revisar as animações do Hub Central, Symples Music e Symples Play. O Studio começa pela composição `Hub` e inclui `Interactions` para revisar as curvas da interface. A composição `Symples` mostra as três marcas juntas. Use Node 24 e execute os comandos na raiz do projeto.

| Comando | Resultado |
| --- | --- |
| `npm run motion:setup` | Instala as dependências isoladas do Studio a partir do arquivo de versões. |
| `npm run motion` | Abre o Remotion Studio para editar e percorrer os quadros. |
| `npm run motion:compile` | Atualiza as aberturas, o ícone do Hub e a biblioteca compartilhada do Hub, Music, Play e Karaokê. |
| `npm run motion:check` | Compara os arquivos gerados com as fontes e executa os testes de navegador. Use `CHROMIUM_PATH` se o Chromium estiver fora de `/usr/bin/chromium`. |
| `npm run motion:render` | Renderiza os dois vídeos de revisão em `scripts/brand-motion/out/`. |

## Como criar ou alterar uma animação

1. Defina as curvas em `timeline.mjs` e a arte em `scene.mjs`. Registre a composição em `studio.jsx` e use o quadro atual como relógio. Para inspecionar um quadro estático, rode `npm --prefix scripts/brand-motion run still -- out/frame.png --frame=15`.
2. Compartilhe a geometria entre a composição de revisão e a interface. Em `hub.mjs`, a posição final é calculada a partir das duas marcas. No vídeo, o destino é um cabeçalho ilustrativo. No site, `runtime.mjs` mede a marca visível do login ou do cabeçalho. Sem destino, a marca termina no centro.
3. Compile e teste. O compilador bloqueia dependências externas no script de abertura e limita o tamanho a 10 KiB com gzip. Use SVG, CSS e a Web Animations API para executar as curvas. Mantenha o retorno imediato dos controles simples conforme os tokens do `DESIGN.md`.
4. Publique as fontes e os arquivos gerados juntos. Para atualizar as demonstrações, copie `out/Hub.mp4` e `out/Symples.mp4` para `public/hub-convergencia.mp4` e `public/symples-motion.mp4`. Esses vídeos são acessados só por link direto.

A duração da demonstração é independente da abertura real. A rotação continua até a tela estar pronta. A saída pode começar em qualquer quadro e tem uma versão curta para carregamentos rápidos. A preferência por movimento reduzido dispensa a abertura.

O Vite incorpora o script no HTML do Hub. Ao publicar mudanças no Music ou no Play, gere o HTML e a política de conteúdo do Worker a partir do mesmo script e atualize a versão do cache em `integrations/driveflin/music/sw.js` quando a entrega do Music mudar.

## Interações

Edite as curvas em `interactions.mjs` e o adaptador em `ui.mjs`. A composição `Interactions` permite percorrer exemplos quadro a quadro. Rode `npm run motion:compile` e versione também `src/shared/motion/symples-ui.js` e `integrations/driveflin/karaoke/motion.txt`. O compilador exige que os dois arquivos coincidam e mantém o adaptador abaixo de 4 KiB gzip, sem dependências externas.

Os clientes usam `SymplesUI` com a Web Animations API. Use `play` para um elemento, `cascade` para até seis, `snapshot` e `land` para a mesma arte em duas telas e `arrange` para reordenar elementos existentes. Faça primeiro a atualização funcional. A animação pode ser cancelada a qualquer momento e nenhum controle depende dela. O modo econômico simplifica os movimentos. Ao ocultar a página ou pedir movimento reduzido, as animações ativas param.

Para verificar os comandos e a abertura em grupo, use `cinema/test-play900.mjs` somente em um servidor local na porta 8802 com banco descartável, senha local e vídeo de teste. Os testes de interface de Music usam dados simulados e não acessam o Drive.

A composição Sorte permite revisar o trevo do Hub Sorte. A compilação gera integrations/hub-sorte/app/sorte-motion.css e o comando de verificação detecta diferenças entre a curva Remotion e o CSS publicado.
