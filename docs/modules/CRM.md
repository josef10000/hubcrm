# 🚀 Guia Mestre: Dominando o HubCRM

Bem-vindo ao **HubCRM**, a plataforma definitiva para gestão de margem alta, cultura de performance e automação de serviços. Este guia serve como o ponto de partida para entender como cada engrenagem do sistema se conecta para escalar o seu negócio.

## 🧭 Visão Geral do Sistema

O HubCRM não é apenas um lugar para cadastrar clientes; é um ecossistema projetado para:
1. **Atrair e Converter**: Através do módulo de [Leads](./Comercial_Leads.md).
2. **Entregar com Excelência**: Usando a gestão de [Projetos](./Operacao_Projetos.md).
3. **Gerir com Lucratividade**: Monitorando o [Financeiro BI](./Financeiro_BI.md).
4. **Reter e Evoluir Talentos**: Com o módulo de [Pessoas & Cultura](./Pessoas_Cultura.md).
5. **Centralizar o Conhecimento**: Através da [Wiki](./Wiki_Conhecimento.md).

---

## 🔗 Como os Módulos se Conectam

O grande diferencial do HubCRM é a **interconectividade**:
- **Do Lead ao Projeto**: Quando um Lead é marcado como "Vendido", o sistema o transforma automaticamente em um Cliente e inicia o checklist de etapas definido nas [Configurações](./Configuracoes.md).
- **Do Chat ao Suporte**: Uma conversa no [Chat](./Comunicacao_Chat.md) pode virar um [Ticket de Suporte](./Suporte_Tickets.md) com um clique, garantindo que nada se perca.
- **Do Financeiro ao Dashboard**: Cada pagamento via Asaas ou comissão paga alimenta em tempo real as métricas de **LTV, ROI e Churn** no dashboard principal.
- **Da Wiki ao Onboarding**: Os manuais da Wiki são usados como base para o treinamento de novos colaboradores no módulo de Pessoas.

---

## 🛠️ Primeiros Passos para Administradores

Se você está começando agora, siga esta ordem lógica:
1. **Identidade**: Personalize a cor e o nome da sua organização nas [Configurações](./Configuracoes.md).
2. **Processos**: Defina suas "Etapas de Projeto" e "Perguntas de Onboarding".
3. **Equipe**: Convide seu time e peça para que cada um preencha seu perfil e matriz de competências.
4. **Cultura**: Suba os 3 primeiros manuais essenciais na Wiki (ex: Manual de Boas-vindas, Regras de Chat, Processo de Suporte).

---

## 💡 A Filosofia HubCRM

> [!TIP]
> **Automação com Toque Humano.** Use o sistema para automatizar o que é repetitivo (cobranças, checklists, métricas) para que você e sua equipe tenham tempo de focar no que importa: o relacionamento com o cliente e o crescimento dos talentos.

---

### 📂 Sumário de Módulos
- [Dashboard Estratégico](./Dashboard.md)
- [Comercial & Leads](./Comercial_Leads.md)
- [Financeiro BI & Lucratividade](./Financeiro_BI.md)
- [Faturamento & Billing](./Financeiro_Billing.md)
- [Pessoas & Cultura](./Pessoas_Cultura.md)
- [Projetos & Operação](./Operacao_Projetos.md)
- [Comunicação & Chat](./Comunicacao_Chat.md)
- [Wiki de Conhecimento](./Wiki_Conhecimento.md)
- [Suporte & Tickets](./Suporte_Tickets.md)

### Produtos digitais, software e micro SaaS

Em **Produtos → Novo Produto/Editar → Produto e entrega**, configure formato, nicho, página de vendas, aplicativo publicado, checkout externo, página de obrigado e suporte. O valor da aba Geral corresponde ao período escolhido para cada assinatura configurada, mensal ou anual. Produtos antigos mantêm seu comportamento de cobrança até receberem uma configuração explícita.

A mesma aba permite cadastrar o nome do plano, selecionar o funil, guardar links de materiais internos e instruções para o comprador. O vínculo com o funil também aparece no Studio. A lista de Produtos abre os destinos em uma nova aba e mantém o checkout do Hub disponível para copiar.

Escolha **Link após pagamento aprovado** para liberar o destino de entrega na confirmação do checkout próprio. A consulta usa uma credencial temporária exclusiva e valida o pedido e o pagamento no Asaas. O destino e as instruções de entrega ficam fora dos metadados públicos do checkout. Materiais internos e referências de integração permanecem internos. Um destino externo com URL pública continua sujeito aos controles de acesso do serviço que o hospeda.

Convites, licenças e ativação por API ficam identificados como aguardando integração. A referência da integração é um identificador lógico. Cadastre segredos no servidor. A criação de conta, suspensão por inadimplência, renovação de licença e notificações ao comprador dependem do conector do software. Checkouts externos exigem sua própria confirmação de pagamento ou uma entrega manual. O acesso nesta versão é exibido na sessão de confirmação da compra; recuperação independente e reenvio automático exigem uma integração de entrega.
