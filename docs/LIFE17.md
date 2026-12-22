# Hub Central 17.0 · Modo Vida e Hub City TV

## Como observar

- No Office, selecione um agente em **Agentes → Modo Vida → Passaporte**. Consulte o saldo virtual, os últimos quatro gastos, o carimbo desejado e a coleção de locais. O modo privacidade oculta esses detalhes. As preferências e os encontros anteriores continuam nas seções de hábitos e amizades.
- Deixe o agente livre por um tempo. As rotinas escolhem passeios conforme interesses, hábitos, horário, necessidade e saldo. Uma tarefa real continua tendo prioridade. Não existe conversão dos créditos em dinheiro, acesso ao financeiro ou consumo de IA.
- Na Hub City TV, use Cinema para assistir às histórias. Mova o ponteiro durante um acompanhamento e veja o perfil do morador. A ficha desaparece com os controles. O panorama Cidade continua fixo, e movimento reduzido dispensa a montagem de histórias.
- Observe uma mesa depois que o cliente se levantar. Na cafeteria, nos food trucks e na praça de alimentação, uma ocupação de pelo menos quatro segundos pode deixar marcas até o fim do serviço. Após a rega, flores crescem gradualmente na estufa. Equipamentos usados aguardam a ronda de manutenção. Essas marcas são da cena em exibição e desaparecem ao descarregá-la.
- No panorama, a luz solar orienta as sombras. Nuvens projetam áreas de penumbra móvel. A chuva espalha poças ao longo de 45 segundos e as luzes noturnas se refletem no chão molhado. A mudança usa a previsão e o relógio de Carapicuíba já integrados.

## Regras locais

Cada passaporte começa com 20 créditos, recebe 14 a cada 15 minutos com limite de 99 e ganha cinco ao completar cada grupo de quatro lugares diferentes. Uma permanência de 20 segundos pode consumir uma vez por visita quando há saldo. As 18 categorias de consumo incluem atividades como café, boliche, cinema e robótica. A coleção oferece metas individuais e orienta escolhas de lazer. Alimentação essencial e compromissos sociais continuam disponíveis mesmo quando faltam créditos.

A TV mantém moradores fictícios separados do cadastro dos agentes. Episódios podem surgir por amizade, fome em comum, cansaço, chuva, créditos e lembrança de uma partida anterior. A escolha ocorre uma vez no começo do episódio e a dupla é preservada. Há sete variações contextuais adicionais, combinadas com o repertório preexistente e as séries diárias. A câmera considera proximidade, reencontros, partidas, trabalho, sessões e festivais próximos. O diretor registra as salas de cada sequência antes de escolher o próximo destino.

O estado dos agentes usa o armazenamento local da operação. A TV mantém um mundo local independente e não recebe dados financeiros ou acesso autenticado. O histórico da simulação é limitado. Fechar a guia salva o estado se o navegador permitir. Limpar dados locais, usar modo privado ou abrir guias simultâneas pode afetar a continuidade. A economia não produz registros empresariais.

## Validação

Execute na raiz do projeto:

```sh
node_modules/.bin/vitest run src/domains/nexus/office/world12 src/domains/nexus/office/lifeCycle.test.ts src/domains/nexus/office/phaser/rounds16.test.ts
```

O teste de oito horas acelera o relógio da simulação. Não mede GPU ou consumo de energia durante oito horas reais.
