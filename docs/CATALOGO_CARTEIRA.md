# Catálogo de contas e cartões da carteira

Consulta editorial em **02/12/2026**, nas páginas oficiais abaixo. Fonte no código:
`src/domains/finance/personal/walletCatalog.ts`.

O catálogo reúne 52 modelos de cartão e 24 produtos de conta, em uma seleção de
referências dos 13 emissores já suportados pelo Hub.
Não é uma lista exaustiva de todos os cartões, edições, co-brands, segmentos ou
produtos de cada banco. Não representa proposta de abertura, elegibilidade,
concessão de crédito, anuidade ou recomendação financeira. O cadastro é um registro
pessoal do instrumento que o usuário já possui.

## Referências consultadas

| Instituição | Contas de referência | Cartões de referência e fonte oficial |
|---|---|---|
| Nubank | [Conta Nubank](https://nubank.com.br/nu/conta) | [Roxinho Gold / Platinum](https://nubank.com.br/nu/cartao), [Ultravioleta Mastercard Black](https://nubank.com.br/ultravioleta/cartao-black) |
| Itaú | [Corrente, poupança vinculada e salário](https://www.itau.com.br/contas) | [Click Platinum legado](https://www.itau.com.br/cartoes/contratos), [Uniclass Platinum Visa / Mastercard e Black](https://www.itau.com.br/uniclass/cartoes), [Personnalité Black](https://www.itau.com.br/personnalite/cartoes/personnalite-mastercard-black) |
| Bradesco | [Corrente / Conta Fácil e poupança](https://banco.bradesco/html/classic/atendimento/atendimento.shtm) | [Neo Visa Platinum](https://banco.bradesco/ativacao-limite-gradual/sobre-o-cartao/), [Exclusive Elo Mais](https://banco.bradesco/cartoes/hotsitefidelidade/), [Prime Visa Infinite, Mastercard Black e Elo Nanquim](https://banco.bradesco/html/prime/produtos-servicos/cartoes/credito.shtm) |
| Santander | [Corrente, poupança e salário](https://www.santander.com.br/contas) | [Free Visa / Mastercard](https://www.santander.com.br/cartao-de-credito/free), [Elite Visa Signature / Mastercard Platinum](https://www.santander.com.br/hotsite/elite-platinum/), [Unique](https://www.santander.com.br/cartao-de-credito), [Unlimited](https://www.santander.com.br/cartao-de-credito/unlimited/) nas variantes Mastercard Black e Visa Infinite |
| Banco do Brasil | [Corrente / poupança](https://www.bb.com.br/site/pra-voce/contas/) e [salário](https://www.bb.com.br/site/pra-voce/autoatendimento-pela-internet/) | [Ourocard Fácil Visa, Visa Gold, Visa Platinum, Visa Infinite e Elo Nanquim](https://www.bb.com.br/site/pra-voce/cartoes-de-credito/todos-os-cartoes/) |
| CAIXA | [Corrente e poupança](https://www.caixa.gov.br/voce/contas/Paginas/default.aspx), [salário](https://www.caixa.gov.br/voce/contas/conta-corrente/perguntas-frequentes/Paginas/default.aspx) | [Internacional Visa / Mastercard](https://www.caixa.gov.br/voce/cartoes/credito/internacionais/Paginas/default.aspx), [Gold Visa / Mastercard](https://www.caixa.gov.br/voce/cartoes/credito/gold/Paginas/default.aspx), [Visa Platinum](https://www.caixa.gov.br/voce/cartoes/credito/platinum/Paginas/default.aspx), [Visa Infinite](https://www.caixa.gov.br/voce/cartoes/credito/infinite/Paginas/default.aspx), [Elo Nanquim](https://www.caixa.gov.br/voce/cartoes/credito/nanquim/Paginas/default.aspx) |
| Inter | [Conta digital](https://inter.co/pra-voce/cartoes/) | [Gold, Platinum, Prime e Win](https://inter.co/pra-voce/cartoes/); [lista de cartões do suporte](https://ajuda.inter.co/cartao/quais-cartoes-estao-disponiveis-no-inter) |
| C6 Bank | [Conta corrente digital](https://www.c6bank.com.br/conta-digital/) | [C6 Standard Mastercard](https://www.c6bank.com.br/blog/qual-e-a-bandeira-do-cartao-do-c6-bank), [Platinum](https://www.c6bank.com.br/cartao-platinum/), [Carbon Mastercard Black](https://www.c6bank.com.br/cartao-c6-carbon-mastercard-black/); [guia oficial de design](https://www.c6bank.com.br/carbon-brand-space/card-design/) |
| BTG Pactual | [Conta corrente](https://banking.btgpactual.com/conta-corrente) | [Gold, Platinum e Black](https://banking.btgpactual.com/cartao-de-credito) |
| XP | [Conta digital](https://www.xpi.com.br/produtos/conta-digital/) e [conta investimento](https://www.xpi.com.br/documentos/faq-pagina-de-cartoes/) | [XP One, Infinite e Legacy](https://www.xpi.com.br/produtos/cartao-de-credito/) |
| Mercado Pago | [Conta digital / de pagamento](https://www.mercadopago.com.br/conta) | [Mercado Pago Visa Gold](https://www.mercadopago.com.br/blog/como-funciona-cartao-credito-mercado-pago) |
| PicPay | [Conta digital](https://www.picpay.com/pt-br/pf/conta-digital) | [PicPay Card Gold, Platinum e Black](https://www.picpay.com/pt-br/pf/cartao-de-credito) |
| Sicredi | [Conta corrente](https://www.sicredi.com.br/site/conta-corrente/) e [poupança](https://www.sicredi.com.br/site/blog/financas-pessoais/como-saber-conta-corrente-poupanca/) | [Mastercard Black e Visa Infinite](https://www.sicredi.com.br/site/cartoes/) |

## Fidelidade visual

- **Cor do banco não é cor de todo cartão.** A identidade laranja da conta Inter
  não deve pintar seu cartão Prime. XP One da apresentação atual é prata e XP
  Infinite é escuro; a categoria Mastercard Black do Nubank Ultravioleta não
  significa que seu cartão seja preto.
- Os valores hexadecimais e os acabamentos CSS são **referências aproximadas**.
  Não são especificação industrial, prova de cor nem reprodução oficial perfeita.
  `visualNote` registra os limites; cartão físico pode variar por edição e data.
- `artworkUrl` guarda a origem de imagens do próprio emissor, quando localizada:
  Inter, XP, Itaú, Nubank e CAIXA. É metadado para revisão de assets; a UI não deve
  depender desses domínios ou fazer hotlink automático. Fotografias de contexto
  não devem ser usadas como se fossem a face plana do cartão.
- Os modelos C6 têm cores personalizáveis. A referência Platinum Silver não
  significa que todos os Platinum sejam prata. Outras edições podem ser
  representadas pela aparência personalizada, sem criar produtos fictícios.
- Uma conta é representada na carteira pela identidade do banco. Isso não afirma
  que a representação seja um cartão de débito físico emitido pelo banco.

## Modelos de entrada e referências legadas

Free, Elite, Neo, Ourocard Fácil/Gold/Platinum, CAIXA Internacional/Gold e C6
Standard ampliam a seleção para além dos cartões premium. No Santander Free,
a página confirma as bandeiras Visa e Mastercard, mas não especifica um tier
Gold/Platinum: o catálogo conserva `Free` como categoria comercial, sem adivinhar.
O Neo verificado é **Visa Platinum**, não um suposto Neo Gold.

O Click Platinum foi confirmado nos contratos e identificado como **legado** no
nome da opção. Serve para cadastrar um cartão próprio existente; não é anunciado
como oferta atual para novos clientes. O SX não foi incluído nesta seleção, pois
a fonte oficial atual o distingue do novo Free e não foi confirmada aqui uma
referência visual suficiente. Outros cartões antigos continuam personalizáveis.

## Tipos, integração e atualização

`getBankAccountOptions(bankPreset)` fornece produtos com nome, tipo genérico de
conta já aceito pelo ledger, aparência e fonte. `digital` é a categoria de UI para
as contas digitais/de pagamento; não substitui a natureza jurídica do contrato.
`getBankCardModels(bankPreset)` fornece modelos filtrados por emissor.
`getCardModel(bankPreset, cardModelId)` só resolve modelos do mesmo emissor e
retorna `undefined` para dados antigos, modelo removido ou outro banco.

A categoria e a bandeira pertencem ao modelo. Não inferir Gold/Platinum/Black pela
cor, nome digitado pelo usuário ou banco emissor. O identificador de modelo é
estável; não o renomear quando mudar apenas a arte. O modo personalizado permanece
para produtos ausentes e registros antigos. Não tentar adivinhar automaticamente
o modelo de um cartão já salvo apenas porque o banco passou a ter um catálogo.

A consulta do catálogo é local: não consome BRAPI, Pluggy ou API de banco, não usa
chaves e não faz scraping a cada abertura de formulário. Para ampliar, confirmar
produto/bandeira no emissor, registrar fonte/data, revisar aparência e acrescentar
os testes antes de publicar. Ofertas e imagens podem mudar; o catálogo é editorial,
não sincronização em tempo real.

## Assets usados na interface

As imagens revisadas dos quatro cartões Inter, três cartões XP, Nubank Ultravioleta
e Itaú Uniclass Black ficam em `public/images/wallet/`, comprimidas em WebP com
 dimensão máxima de 560 px e transparência preservada. `walletArtwork.ts` mapeia
 a URL de origem verificada para o arquivo local; não faz hotlink. As URLs originais
 constam do catálogo e as fotos são apresentadas como referência, sem serem
 convertidas em uma suposta face plana oficial. A imagem inicialmente encontrada
 para Personnalité era um ícone de pontos e foi descartada após inspeção visual.

Os cartões da Carteira, da prévia e do painel usam o mesmo componente de face. Os
modelos com referência visual usam composições próprias de emissor, chip, bandeira
e material, respeitando a cor e o acabamento escolhidos na conta do usuário.
O ponteiro move a inclinação e o reflexo discretamente. A miniatura do painel
abre a fatura. Em telas de toque, o cartão da Carteira leva à fatura e o botão
**Ver verso** vira a peça. A privacidade mascara o final e os dias do verso.
Escolher um emissor
 troca as opções e a cor da instituição; escolher um modelo troca cor, acabamento,
 bandeira e categoria. A personalização manual continua disponível e pode ser
 restaurada ao padrão de referência. Identificadores opcionais `accountProductId`
 e `cardModelId` preservam a seleção ao editar/recarregar, sem migrar os registros
 antigos nem alterar saldos e faturas.

## Verificação da entrega

- 205 testes unitários aprovados; 20 testes de regras do Firestore aprovados.
- Quatro jornadas autenticadas aprovadas, incluindo cadastro/edição da carteira,
  vínculo à conta, persistência após recarregar, hover, verso por teclado, movimento
  reduzido e celular sem sobreposição da dock.
- Quatro testes de páginas públicas, typecheck, lint e build aprovados.
- Capturas locais de referência: `wallet-create-desktop.png`,
  `wallet-hover-desktop.png`, `wallet-reduced-motion.png` e
  `wallet-create-mobile.png` em `test-results/` (artefatos de teste, fora do Git).
