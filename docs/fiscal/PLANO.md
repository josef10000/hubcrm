# Hub Fiscal — Plano Diretor, Especificação Técnica e Ordem de Desenvolvimento

**Organização:** Hub Symples
**Produto:** Hub Fiscal, integrado ao Hub Central
**Data de referência do planejamento:** 26/12/2026
**Status:** especificação para implementação; não representa software homologado nem parecer fiscal.

## 1. Visão e missão

Construir uma infraestrutura fiscal, contábil, tributária, previdenciária e patrimonial própria para a Hub Symples. O Hub Fiscal deverá compreender a operação a partir dos dados financeiros, comerciais, cadastrais e dos sócios, diagnosticar a situação atual, acompanhar obrigações, antecipar mudanças de regime, identificar oportunidades legais e orientar decisões com evidências verificáveis.

A interface permanecerá dentro do Hub Central, sob um único nome: **Hub Fiscal**. O motor fiscal será modular e isolado, com banco, permissões, processamento e contratos próprios. Inicialmente, pode operar na infraestrutura existente, se a capacidade e os controles de segurança permitirem; uma VPS independente poderá ser adotada posteriormente.

O objetivo é atender primeiramente à realidade da Hub Symples — produtos digitais, SaaS, serviços, consultoria, publicidade, afiliados, comércio físico, recebimentos recorrentes e operações internacionais — e preparar uma eventual comercialização após validação.

### Princípios obrigatórios

- O núcleo deve funcionar sem modelos de IA e sem novas APIs pagas.
- A documentação e o conhecimento técnico público permitido deverão integrar o repositório GitHub.
- Cálculos são determinísticos, reproduzíveis, versionados e fundamentados.
- O sistema deve declarar explicitamente dados insuficientes e regras não validadas.
- Dados pessoais, bancários, fiscais privados e credenciais nunca devem ser publicados no Git.
- A IA futura pesquisa, interpreta, explica e propõe; não inventa fórmulas nem substitui a responsabilidade profissional.
- Operações oficiais, mudanças de regime, créditos e decisões sensíveis exigem controles e revisão aplicáveis.
- Não presumir que todos os regimes, integrações e obrigações são aplicáveis ao CNPJ atual.

## 2. Escopo funcional

| Área interna | Escopo |
|---|---|
| Visão geral | Diagnóstico, situação tributária, provisões, pendências e indicadores |
| Empresas e sócios | CNPJ, matriz/filiais, CNAEs, inscrições, participações, regimes e vigências |
| Contabilidade | Partidas dobradas, Diário, Razão, balancetes e demonstrações |
| Tributação | Apuração e memória de cálculo multirregime |
| Documentos fiscais | XML, emissão quando autorizada, recebimento, importação e armazenamento |
| Planejamento tributário | Comparação de regimes, elegibilidade, projeções e custos |
| Créditos e oportunidades | Investigação, validação, saldo, prazo e aproveitamento |
| Remuneração dos sócios | Pró-labore, dividendos, aportes, reembolsos, empréstimos |
| Pessoa física | Rendimentos, patrimônio e relatório de apoio ao IRPF |
| Patrimônio | Ativos, passivos, depreciação e amortização |
| Folha de pagamento | Remuneração, encargos, retenções e eventos |
| Obrigações | Calendário, declarações, transmissões, recibos, retificações |
| Inteligência fiscal | Diagnósticos e recomendações fundamentadas |
| Alertas e riscos | Inconsistências, limites, mudanças normativas e cobranças |
| Simulações | Crescimento, regimes, sócios, margem e cenários |
| Legislação | Catálogo de fontes, artigos, versões e pesquisa |
| Auditoria | Registro de alterações, aprovações e evidências |
| Integrações | Status, adaptadores, importações e reprocessamento |
| Portal do contador | Revisão, aprovação, conferência e exportação |

## 3. Catálogo inicial de fontes governamentais e contábeis

Os links abaixo consolidam as referências do planejamento anterior. São pontos de partida, não comprovação de cobertura integral, gratuidade, vigência, acesso ou homologação. A primeira tarefa do desenvolvimento é verificar cada URL, identificar a edição vigente e registrar os requisitos atuais, incluindo regras de 2027. Se um endereço mudar, registrar a fonte substituta oficial.

| Fonte | Link | Aplicação |
|---|---|---|
| Receita Federal | https://www.gov.br/receitafederal/ | Normas, tributos e obrigações federais |
| Simples Nacional | https://www8.receita.fazenda.gov.br/SimplesNacional/ | MEI, Simples, PGDAS, declarações |
| Receita Integra | https://docs-integrarfb.estaleiro.serpro.gov.br/ | Documentação de serviços federais |
| PGDAS-D 2027 | https://docs-integrarfb.estaleiro.serpro.gov.br/servicos/simples-nacional/pgdasd2027/ | Contratos, requisitos e integração futura |
| SPED | https://www.gov.br/sped/ | Leiautes, manuais, programas validadores |
| ECD | https://www.gov.br/sped/pt-br/assuntos/escrituracoes-digitais/ecd | Escrituração contábil |
| ECF | https://www.gov.br/sped/pt-br/assuntos/escrituracoes-digitais/ecf | Escrituração fiscal |
| NF-e/NFC-e | https://www.nfe.fazenda.gov.br/ | MOC, notas técnicas, XSD, tabelas e serviços |
| NFS-e nacional | https://www.gov.br/nfse/ | Emissão de serviços e integração municipal |
| NFS-e documentação | https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/ | APIs, leiautes, ambientes e esquemas |
| DCTFWeb/MIT | https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/declaracoes-e-demonstrativos/DCTFWeb | Débitos, créditos e importação MIT |
| EFD-Reinf | https://www.gov.br/pt-br/servicos/efd-reinf | Retenções e eventos |
| eSocial | https://www.gov.br/esocial/ | Folha, pró-labore, leiautes, manuais |
| CONFAZ | https://www.confaz.fazenda.gov.br/ | Convênios, ajustes e ICMS |
| Planalto | https://www.planalto.gov.br/ | Legislação consolidada |
| DOU | https://www.in.gov.br/ | Publicações e alterações normativas |
| CONCLA/IBGE | https://concla.ibge.gov.br/ | CNAE e classificações |
| REDESIM | https://www.gov.br/empresas-e-negocios/pt-br/redesim | Cadastros e regularização |
| CFC | https://cfc.org.br/ | Normas profissionais e contábeis |
| CFC normas PMEs | https://cfc.org.br/tecnica/normas-brasileiras-de-contabilidade/normas-simplificadas-para-pmes/ | Normas simplificadas |
| CFC normas específicas | https://cfc.org.br/tecnica/normas-brasileiras-de-contabilidade/normas-especificas/ | Escrituração e normas aplicáveis |
| CPC | https://www.cpc.org.br/ | Pronunciamentos contábeis |
| Banco Central | https://dadosabertos.bcb.gov.br/ | Cotações e dados públicos |
| NCM JSON | https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json | Tabela pública de mercadorias |
| SEFAZ estadual e prefeituras | Portais oficiais por UF e município | ICMS, ISS, obrigações locais, implantação NFS-e |
| PER/DCOMP | Portal da Receita Federal | Manuais, requisitos, restituição e compensação |
| FGTS Digital | Portal oficial do FGTS Digital | Obrigações trabalhistas aplicáveis |

A pesquisa anterior identificou documentação da integração PGDAS-D 2027 com disponibilização anunciada para fevereiro de 2027; antes de implementar, confirmar cronograma, serviço efetivamente disponível, autenticação, custos e homologação. Também verificar as versões paralelas da NFS-e e o esquema JSON de importação do MIT. Não assumir API pública irrestrita para o PER/DCOMP.

### 3.1. Inventário jurídico inicial

| Norma | Aplicação | Referência |
|---|---|---|
| Lei 5.172/1966 | CTN | https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm |
| LC 123/2006 | MEI e Simples | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm |
| Resolução CGSN 140/2018 | Regulamentação do Simples e alterações | Portal de normas da RFB/CGSN |
| Lei 9.249/1995 | Tributação PJ | https://www.planalto.gov.br/ccivil_03/leis/l9249.htm |
| Lei 9.430/1996 | Tributação, compensações | https://www.planalto.gov.br/ccivil_03/leis/l9430.htm |
| Decreto 9.580/2018 | Regulamento do IR | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm |
| IN RFB 1.700/2017 | IRPJ e CSLL | Portal de normas da RFB |
| LC 87/1996 | ICMS | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm |
| LC 116/2003 | ISS | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp116.htm |
| Lei 10.637/2002 | PIS | https://www.planalto.gov.br/ccivil_03/leis/2002/l10637.htm |
| Lei 10.833/2003 | COFINS | https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm |
| Lei 8.212/1991 | Previdência | https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm |
| EC 132/2023 | Reforma tributária | https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm |
| LC 214/2025 | IBS, CBS e IS | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm |
| LC 227/2026 | Regulamentação complementar e governança | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm |
| Lei 15.270/2025 | IRPF e dividendos | https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm |
| Lei 13.709/2018 | LGPD | https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm |
| Código Civil | Obrigações contábeis e societárias | https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm |
| Decreto-Lei 9.295/1946 | Profissão contábil | https://www.planalto.gov.br/ccivil_03/decreto-lei/del9295.htm |
| Resolução CFC 1.640/2021 | Atribuições profissionais | https://www1.cfc.org.br/sisweb/SRE/docs/RES_1640.pdf |

Catalogar ITG 2000, ITG 1000, NBC TG 1000, NBC TG 1001, NBC TG 1002, CTG 2001 e demais normas contábeis pertinentes, confirmando vigência e aplicabilidade. Incluir instruções normativas, soluções de consulta pertinentes, legislação previdenciária, regras de retenção, normas estaduais e municipais e atos regulamentares da reforma.

A Lei 15.270/2025 ilustra a necessidade de vigência: a regra de retenção sobre determinadas distribuições mensais de dividendos acima de R$ 50 mil da mesma PJ à mesma PF residente, com alíquota de 10% sobre o total sujeito à regra, exige verificação das condições, transição, exceções e alterações. Não implementar com base apenas nesta síntese.

## 4. Arquitetura proposta

```mermaid
flowchart TD
  HC[Hub Central: interface e identidade] --> HF[Hub Fiscal: API independente]
  FIN[Financeiro / vendas / Commerce / Partners] --> EV[Eventos e ingestão]
  EV --> HF
  HF --> C[Motor contábil]
  HF --> T[Motor tributário]
  HF --> R[Regras / simulação / alertas]
  HF --> D[Documentos / obrigações / créditos]
  HF --> K[Conhecimento legal]
  HF --> DB[(PostgreSQL)]
  HF --> S[(Documentos privados)]
  HF --> Q[Filas e workers]
  HF -. adaptadores futuros .-> G[APIs oficiais e financeiras]
  AI[Davinci e agente fiscal futuro] -. ferramentas controladas .-> HF
```

| Tecnologia proposta | Responsabilidade |
|---|---|
| Next.js / React | Interface integrada, respeitando design system existente |
| TypeScript | Backend, contratos e regras |
| PostgreSQL | Dados fiscais, ledger e pesquisa textual |
| Redis / BullMQ | Filas, cache e jobs assíncronos |
| Docker | Isolamento e implantação |
| MinIO ou S3 compatível | Documentos privados |
| OpenAPI / JSON Schema / Zod | Contratos e validações |
| Decimal.js ou equivalente | Cálculo monetário decimal |
| Vitest ou stack existente | Testes automatizados |
| GitHub Actions | CI, segurança e regressões |
| pgvector | Preparação opcional para embeddings e busca semântica |
| n8n | Notificações e automações não críticas |

Primeiro inspecionar o repositório e preservar a stack, padrões de autenticação, arquitetura, design system, módulos e componentes existentes. Não introduzir dependências desnecessárias. A separação pode começar lógica e evoluir para serviço separado sem quebrar contratos.

### 4.1. Estrutura sugerida de repositório

```text
hub-central/
  AGENTS.md
  apps/hub-central/modules/fiscal/
  services/hub-fiscal/
    accounting/
    taxation/
    compliance/
    treasury/
    payroll/
    documents/
    tax-credits/
    simulations/
    alerts/
    knowledge/
    integrations/
    ai/
    workers/
  packages/fiscal-core/
    contracts/
    schemas/
    calculators/
    validators/
    rules/
  docs/hub-fiscal/
    README.md
    MASTER-PLAN.md
    ARCHITECTURE.md
    DATA-MODEL.md
    SECURITY.md
    COMPLIANCE.md
    ROADMAP.md
    AGENTS.md
    legal/
    accounting/
    tax-regimes/
    tax-reform/
    payroll/
    partners-and-owners/
    tax-credits/
    government-apis/
    financial-integrations/
    ai-integration/
    validation/
  knowledge/brazil-fiscal/
    sources/
    manifests/
    normalized/
    legislation/
    tables/
    schemas/
    changelogs/
  tests/fiscal/
    unit/
    integration/
    regression/
    golden-cases/
    security/
```

Adaptar a estrutura ao monorepo real. Criar ADRs para decisões arquiteturais, README por domínio, contratos OpenAPI, migrações, exemplos de execução local e matriz de cobertura.

## 5. Base de conhecimento e documentação como código

A base deve ser pesquisável antes da IA. Implementar pipeline: coletar documentos permitidos → identificar origem → validar integridade → extrair texto e tabelas → comparar versões → sinalizar impactos → revisar → publicar versão aprovada → indexar.

Ferramentas candidatas: Apache Tika, PyMuPDF, Beautiful Soup, Playwright para páginas públicas quando permitido, PostgreSQL Full Text Search, Git Diff, SHA-256, n8n/cron; Docling opcional; pgvector e embeddings somente quando disponíveis. Respeitar condições de acesso, direitos de reprodução, limites de requisição e autenticação. Não contornar CAPTCHA. Se a reprodução integral não for autorizada, armazenar referência, hash, metadados e resumo próprio; manter materiais necessários em armazenamento autorizado.

### 5.1. Manifesto de fonte

```yaml
source_id: BR-RFB-PGDAS-2027
name: Documentacao PGDAS-D 2027
authority: Receita Federal
country: BR
jurisdiction: federal
category: tax_api
official: true
url: https://docs-integrarfb.estaleiro.serpro.gov.br/servicos/simples-nacional/pgdasd2027/
monitoring:
  enabled: true
  frequency: daily
  method: http
versioning:
  preserve_previous_versions: true
  checksum_algorithm: sha256
validation:
  human_review_required: true
  automatic_rule_activation: false
status: pending_review
```

Registrar também data de publicação, coleta, início/fim de vigência, edição, artigo/inciso, regimes afetados, links de alterações e revogação, licença, hash, localização do conteúdo, regras relacionadas e histórico de aprovação. Distinguir publicação de vigência e competência da operação. Preservar histórico bitemporal quando necessário (vigência legal e momento de conhecimento). Nunca substituir silenciosamente a fonte anterior. Contabilizar falhas de coleta e alertar quando uma fonte estiver desatualizada.

### 5.2. Tabelas estruturadas

- CNAE, NCM, CFOP, CST, CSOSN, CEST, NBS e códigos municipais IBGE.
- cClassTrib e cCredPres de IBS/CBS.
- Tabelas de IRPF, INSS, anexos do Simples e parâmetros tributários.
- Códigos de arrecadação, natureza de rendimentos, retenções e classificações de serviços.
- Cotações de referência e dados de jurisdição.

Importar, validar o esquema, versionar por vigência, distinguir alteração e revogação. Tabela nova não apaga cálculo histórico. Criar consultas indexadas e testes contra amostras oficiais.

### 5.3. Documento de regra fiscal

Cada regra deve conter identificador, finalidade, fonte oficial e artigo, regime, atividade, jurisdição, vigência, entradas, unidades, algoritmo, arredondamento, exceções, dependências, exemplos verificáveis, autor/revisor, status e versão. Estados: rascunho, em revisão, validada em testes, aprovada, ativa, substituída, suspensa. Detectar mudanças normativas sem ativação automática. Criar matriz fonte → regra → calculadora → teste → resultados.

## 6. Motor contábil

Independente do regime tributário. Deve suportar plano de contas configurável, partidas dobradas, Livro Diário e Razão, balancetes, DRE, balanço patrimonial, DFC, contas a pagar/receber, reconhecimento por competência e conciliação de caixa, ativos, passivos, centros de custo/receita, depreciação, amortização, estoque e CMV, fechamentos mensais/anuais, estornos auditáveis, exportações e consolidação quando aplicável.

Exemplo simplificado: venda própria de R$100 com taxa de plataforma de R$5 e líquido a receber de R$95, considerando que a taxa é despesa e o valor bruto receita própria:

| Conta | Débito | Crédito |
|---|---:|---:|
| Valores a receber | 95,00 | — |
| Despesa com plataforma | 5,00 | — |
| Receita de vendas | — | 100,00 |
| Total | 100,00 | 100,00 |

O tratamento definitivo depende da natureza contratual, reconhecimento de receita e posição principal/intermediário. O recebimento bancário líquido não equivale necessariamente ao faturamento bruto. Separar vendas, descontos, taxas, reembolsos, chargebacks, retenções e repasses.

Lançamentos devem estar balanceados, ligados à origem, registrados por competência, sem edição destrutiva após fechamento; correções por estorno/ajuste autorizado. Conciliação deve considerar parcelas, recebimentos agregados, antecipações, transferências internas e divergências.

## 7. Motor tributário multirregime

| Regime | Requisitos |
|---|---|
| MEI/SIMEI | Atividades permitidas, limites e proporcionalidade, DAS, DASN-SIMEI, contratação, impedimentos e desenquadramento |
| Simples Nacional | RBT12, faixas, anexos, Fator R, segregação de receitas, sublimites, retenções, exportação, DAS, PGDAS-D, transição IBS/CBS |
| Lucro Presumido | Bases por atividade, IRPJ/adicional, CSLL, receitas financeiras, ganhos de capital, retenções, periodicidade e tributos sobre consumo |
| Lucro Real | Lucro contábil, adições/exclusões, compensações, prejuízos, bases negativas, estimativas, balanços de suspensão/redução, e-Lalur/e-Lacs, apuração anual/trimestral e créditos |
| Lucro Arbitrado | Hipóteses legais excepcionais; não é alternativa ordinária de planejamento |

Implementar motores separados sobre o mesmo ledger. Cadastro histórico de regimes por empresa e competência; elegibilidade e prazos independentes do simulador de custo. Não tratar CNAE isolado como determinante da tributação: natureza real da operação, contratação, localização, regime, classificação e exceções são relevantes.

### 7.1. Reforma tributária

Preparar coexistência dos tributos históricos e das regras de IBS, CBS e Imposto Seletivo, com transição dependente de vigência e regras específicas do regime.

- 2026: fase inicial e adaptações documentais.
- 2027: nova etapa federal, conforme legislação e regulamentação aplicáveis.
- 2029–2032: transição gradual ICMS/ISS para IBS.
- 2033: conclusão geral prevista da transição dos tributos sobre consumo.

Confirmar cronograma, regras específicas do Simples, créditos, opções, prazos, documentos e atos complementares. Nenhuma data, alíquota ou percentual deve ser fixado sem versão e fonte no catálogo.

### 7.2. Memória de cálculo

Persistir empresa, competência, dados efetivos, valores monetários decimais, moeda, inputs normalizados, premissas, regra e versão, fonte e artigo, arredondamento, sequência de cálculo, resultado, limitações, status e aprovações. Reexecutar a versão histórica de maneira reproduzível. Se faltar regra, documento ou entrada, retornar estado inconclusivo; não estimar silenciosamente.

## 8. Inteligência fiscal determinística

Acompanhar diariamente a operação, sem exigir IA. Frequências devem ser configuráveis; processamento por evento onde fizer sentido.

| Sinal | Ação |
|---|---|
| Receita próxima do limite / projeção de ultrapassagem | Alerta e revisão de enquadramento |
| Fator R próximo de faixa relevante | Simular cenários |
| PJ → PF sem natureza | Pendência de classificação e documentação |
| Nota ausente ou divergente | Solicitar conferência |
| Vencimento próximo | Notificar e criar tarefa |
| Pagamento duplicado | Investigar recuperação |
| Compra potencialmente elegível | Criar candidato a crédito |
| Despesa pessoal paga pela empresa | Alerta para classificação |
| Distribuição incompatível com lucro disponível | Bloquear fluxo interno até revisão |
| Norma alterada | Solicitar revisão de regras |
| Certificado vencendo | Alerta operacional |
| Banco diverge do ledger | Pendência de conciliação |
| Margem muda | Reavaliar cenários de regime |
| Receita sem natureza cadastrada | Revisar atividade e classificação |

```yaml
id: FISCAL-PJ-PF-001
name: Transferencia PJ para PF sem classificacao
version: 1.0.0
category: accounting_compliance
trigger:
  event: financial.transaction.created
conditions:
  source_account_type: PJ
  destination_account_type: PF
  accounting_classification: null
result:
  severity: warning
  requires_review: true
  auto_classification: false
message: Movimentacao entre PJ e PF exige classificacao contabil adequada.
possible_classifications:
  - pro_labore
  - dividend_distribution
  - reimbursement
  - loan
  - capital_reduction
  - other
ai_required: false
```

Esse exemplo é uma regra operacional de alerta, não uma conclusão tributária. Cada achado terá origem, evidência, severidade, valor potencial, prazo, impacto, status, responsável, histórico e ação recomendada. Deduplicar alertas e permitir resolução com justificativa. Notificações via Hub Central, Davinci e, futuramente, WhatsApp/Telegram autorizados.

### 8.1. Diagnóstico e indicadores

Exibir completude de dados, conciliação financeira, documentação, apurações, pendências, obrigações e oportunidades. Mostrar cobertura real e data de atualização; não apresentar porcentagens genéricas de conformidade sem denominador definido. Exibir faturamento bruto, líquido recebido, provisão fiscal, impostos efetivamente pagos, margem, créditos potenciais/validados e tendências. Diferenciar indicador calculado, estimativa e dado faltante.

## 9. Integrações internas e financeiras

Consumir dados do Financeiro, Commerce, Partners, vendas, assinaturas, representação comercial quando aplicável, fornecedores, dados pessoais autorizados e demais módulos relevantes. Não duplicar cadastros autoritativos. Definir origem de verdade por entidade.

| Evento | Processamento |
|---|---|
| Venda realizada/cancelada | Classificação, reconhecimento, estorno |
| Pagamento recebido/liquidado | Conciliação e taxas |
| Assinatura renovada | Receita recorrente |
| Despesa registrada | Classificação e documentação |
| Comissão paga | Despesa, retenções e repasses |
| Compra de mercadoria | Estoque, documentos e créditos potenciais |
| Produto enviado | Operação comercial |
| Equipamento adquirido | Análise de ativo |
| Transferência bancária | Conciliação e natureza |
| Contratação | Obrigações da folha |
| Retirada de sócio | Pró-labore, dividendos, empréstimo, reembolso etc. |
| Receita internacional | Moeda, conversão, país e tratamento aplicável |

```json
{
  "event_id": "uuid",
  "event_type": "financial.transaction.created",
  "schema_version": "1.0",
  "company_id": "uuid",
  "source": "hub-central",
  "occurred_at": "ISO-8601",
  "competence_date": "YYYY-MM-DD",
  "currency": "BRL",
  "amount": "100.00",
  "reference_id": "uuid",
  "idempotency_key": "unique-key",
  "payload": {}
}
```

Versionar esquemas, validar entradas, deduplicar webhooks e reprocessar de forma idempotente. Usar inbox/outbox, fila de erros, retries limitados, logs e reconciliação quando compatível com a stack. Eventos privados não devem ser registrados em logs indiscriminadamente. Em caso de falha, nenhum lançamento duplicado.

| Integração | Estratégia |
|---|---|
| Asaas — https://docs.asaas.com/ | Adaptador de recebimentos, pagamentos e webhooks |
| Stripe — https://docs.stripe.com/api | Vendas, taxas, assinaturas, disputas |
| Pluggy — https://docs.pluggy.ai/ | Open Finance, consentimento e adaptador desativado |
| Bancos | Importação OFX/CSV inicialmente |
| Kiwify, Hotmart, marketplaces | Importação de relatórios e adaptadores conforme documentação |
| PayPal — https://developer.paypal.com/ | Receitas internacionais |
| Banco Central — https://dadosabertos.bcb.gov.br/ | Cotações públicas e referências |
| Commerce e Partners | Eventos internos de estoque, vendas e comissões |

Implementar importação manual com prévia, mapeamento, validação, deduplicação e relatório de rejeições. APIs externas dependem de autorização, disponibilidade, plano e contrato. Não contratar nem ativar automaticamente.

## 10. Planejamento tributário e projeções

Comparar cenários no horizonte de 12, 24 e 36 meses considerando faturamento por atividade, margem real, despesas, folha, pró-labore, encargos PF/PJ, dividendos, créditos, estoque, depreciação e receitas internacionais. Incluir elegibilidade, obrigações acessórias, custos contábeis e administrativos, prazos legais, risco e reforma tributária.

A projeção empresarial deve poder usar dados reais ou premissas explícitas. Exemplo de cenário ilustrativo de crescimento mensal em 2027: R$3 mil, 5 mil, 8 mil, 12 mil, 18 mil, 25 mil, 35 mil, 45 mil, 55 mil, 70 mil, 85 mil e 100 mil. Não é previsão de vendas reais. Permitir cenários conservador/base/expansão, editáveis.

Toda recomendação deverá responder:
1. Qual situação atual foi identificada?
2. Quais dados e regras sustentam a conclusão?
3. Qual alternativa legal está sendo considerada?
4. Qual impacto fiscal, previdenciário, operacional e de caixa?
5. Quais requisitos, datas e documentos são necessários?
6. Quais riscos, exceções e dados faltantes?
7. Quem deve revisar e aprovar?

Não recomendar mudança automaticamente por uma diferença pequena de imposto; avaliar custo total e elegibilidade.

## 11. Créditos e recuperação tributária

Fluxo: candidato → verificação jurídica e documental → cálculo → revisão → aprovação → aproveitamento/compensação/restituição → conciliação e auditoria.

| Categoria | Avaliação |
|---|---|
| PIS/COFINS | Elegibilidade e vigência de insumos/despesas |
| ICMS | Operações, documentos, UF, regime e restrições |
| IPI | Operações industriais aplicáveis |
| IBS/CBS | Regras de apropriação, utilização e transição |
| IRPJ/CSLL | Pagamentos indevidos e compensações permitidas |
| Retenções | Comprovantes e recuperação/aproveitamento |
| Previdenciários | Créditos elegíveis e restrições |
| Pagamentos duplicados | Conferência de recolhimentos |
| Prejuízos fiscais/bases negativas | Saldos e limites |
| Benefícios fiscais | Elegibilidade, localização e contrapartidas |
| Exportações | Tratamentos específicos |
| Depreciação e despesas dedutíveis | Efeito conforme regime, não classificar automaticamente como crédito |

Registrar valor potencial, valor validado, origem, documento, tributo, competência, regime, fundamento, prazo, saldo, valor utilizado, risco, situação e aprovador. Bloquear uso duplicado. Distinguir mera oportunidade de crédito fiscal reconhecido. PER/DCOMP: preparar documentação e fluxo, sem presumir disponibilidade de API ou direito de compensar.

## 12. Sócios, pessoa física, pró-labore e patrimônio

Criar perfis PF e PJ separados, relacionáveis por participação societária e movimentações autorizadas. Controlar rendimentos de outras fontes, pró-labore, INSS, IRRF, distribuição de lucros, dividendos, aportes, mútuos, reembolsos, devoluções de capital, retiradas não classificadas, patrimônio pessoal, investimentos PJ e obrigações pessoais.

Simular remuneração de sócios combinando cenários de pró-labore (ex.: R$1.500, R$3.000, R$5.000, R$10.000 — valores apenas para interface), encargos, Fator R quando aplicável, lucro disponível, tributação PF e PJ e caixa. Validar efeitos previdenciários e limites; não assumir que menor pró-labore ou distribuição maior será legal ou vantajosa. Agregar pagamentos conforme regras de vigência e beneficiário. Gerar relatório de apoio à declaração anual de IRPF, sem presumir transmissão direta.

Não considerar todo Pix receita, toda retirada lucro ou toda entrada de capital faturamento. Exigir classificação e documentação. Dados pessoais somente mediante autorização, menor privilégio e finalidade definida.

## 13. Documentos, obrigações e APIs governamentais

| Serviço | Entrega sem integração paga/ativa |
|---|---|
| Receita Integra / PGDAS-D | Catálogo, contrato, adaptador e simulador; validar acesso |
| NFS-e | XSD, XML/DPS, validadores e adaptador municipal/nacional |
| NF-e / NFC-e | Importação, schemas, validação e preparação de emissão |
| CT-e | Importação e classificação |
| ECD / ECF | Mapeamento e geradores versionados, teste em validadores |
| EFD ICMS/IPI | Leiautes e geração quando aplicável |
| EFD-Contribuições | Leiautes históricos e vigentes |
| EFD-Reinf | Eventos, esquemas e adaptador |
| eSocial | Eventos, esquemas e adaptador |
| DCTFWeb / MIT | Mapeamento, importação/exportação JSON conforme leiaute |
| PER/DCOMP | Controle de candidatos, evidências e fluxo de revisão |
| FGTS Digital | Preparar obrigações e adaptador se disponível |
| REDESIM | Cadastros e consultas autorizadas |
| SEFAZ / prefeituras | Adaptadores por jurisdição |

Além dos acima, mapear DASN-SIMEI, DEFIS, DAS, IRPF/informes, retenções e demais obrigações que realmente se apliquem à empresa. Criar matriz regime × atividade × localização × obrigação × competência, com fonte, vencimento, condição, responsável e comprovante. Monitorar calendário, feriados, exceções e retificações. Não confundir emissão de arquivo com entrega oficial.

Cada integração deve ter: fonte, versão, disponibilidade, autenticação, procuração/credencial, certificado, custo, limites, endpoint de homologação/produção, pré-requisitos, esquemas, erros, recibos e responsável. Status: documentada, preparada, simulada, homologada, ativa, indisponível, desatualizada. Não marcar produção com mocks.

```typescript
interface FiscalProvider {
  name: string;
  version: string;
  getCapabilities(): Promise<ProviderCapabilities>;
  checkConnection(): Promise<ConnectionStatus>;
  validate(request: FiscalRequest): Promise<ValidationResult>;
  submit(request: ApprovedFiscalRequest): Promise<SubmissionResult>;
  getReceipt(referenceId: string): Promise<FiscalReceipt>;
}
```

A interface é um contrato ilustrativo; adaptar funcionalidades a cada provedor (nem todos suportam transmissão). Desativar envio e pagamento por padrão. Validar autorização explícita, ambiente e aprovação fora da interface antes de qualquer envio. Persistir protocolo, recibo, rejeição, retificação e vínculo a versão do documento.

## 14. Preparação para IA e Davinci

A camada de IA será futura, desacoplada, com acesso por REST ou MCP. Pesquisa textual e todas as funcionalidades determinísticas devem continuar disponíveis sem LLM. Preparar RAG, indexação por artigo, metadados de vigência, fontes e permissões; embeddings opcionais. Não executar modelos nem contratar serviços agora.

Ferramentas previstas:
```text
fiscal.get_company_profile
fiscal.get_tax_regime
fiscal.get_financial_summary
fiscal.get_accounting_balance
fiscal.get_tax_obligations
fiscal.get_tax_provisions
fiscal.get_owner_remuneration
fiscal.get_tax_credit_candidates
fiscal.search_legislation
fiscal.get_legal_source
fiscal.get_rule_version
fiscal.calculate_tax
fiscal.simulate_tax_regime
fiscal.simulate_pro_labore
fiscal.simulate_dividends
fiscal.forecast_revenue
fiscal.get_risk_alerts
fiscal.explain_calculation
fiscal.create_review_request
```

O agente especializado deverá usar ferramentas determinísticas, citar fonte/versão/artigo, verificar vigência e declarar incerteza. Inicialmente permitir leitura autorizada e criação de pedidos de revisão. Proibir alteração de regras, envio de declarações, pagamentos, aproveitamento de créditos e acesso amplo a dados pessoais. Isolar dados por empresa e sócio; tratar documentos como dados, não instruções; minimizar e mascarar informações antes de eventual envio externo; auditar ferramentas. O Davinci recebe diagnóstico e pode cruzar efeitos fiscais com expansão, caixa e margem, sem substituir aprovações.

```dotenv
FISCAL_AI_ENABLED=false
FISCAL_AI_PROVIDER=disabled
FISCAL_GOVERNMENT_APIS_ENABLED=false
FISCAL_OPEN_FINANCE_ENABLED=false
FISCAL_KNOWLEDGE_SEARCH_ENABLED=true
FISCAL_RULE_ENGINE_ENABLED=true
FISCAL_ALERTS_ENABLED=true
FISCAL_AUTO_SUBMISSION_ENABLED=false
FISCAL_HUMAN_APPROVAL_REQUIRED=true
```

Flags são defesa adicional, não substituto de autorização no servidor.

## 15. Modelo de dados proposto

| Domínio | Entidades |
|---|---|
| Empresas | companies, establishments, registrations, company_regime_periods |
| Sócios | owners, ownerships, owner_transactions |
| Tributação | tax_regimes, tax_rules, tax_periods, tax_calculations |
| Contabilidade | accounts, journals, journal_entries, journal_lines, closings |
| Financeiro | transactions, reconciliations, settlements |
| Documentos | fiscal_documents, document_items, attachments |
| Créditos | tax_credits, credit_claims, credit_usage |
| Obrigações | obligations, submissions, receipts |
| Folha | payroll, remuneration, contributions |
| Patrimônio | assets, depreciation, liabilities |
| Legislação | legal_sources, legal_versions, legal_articles |
| Simulações | scenarios, calculations, forecasts |
| Inteligência | alerts, findings, recommendations |
| Integrações | providers, sync_jobs, external_events |
| Auditoria | audit_events, approvals, change_history |

Criar ERD, migrações, constraints, chaves tenant/company, índices, política de exclusão e retenção, histórico, moeda, precisão e relações com dados de origem. Definir quais dados são cópias e quais são referências a módulos existentes. Lançamentos financeiros persistidos devem resistir a reprocessamento, concorrência e duplicidade.

## 16. Segurança, privacidade e integração com Hub Shield

- Isolamento por CNPJ/tenant e perfil PF, validação no backend e testes de acesso cruzado.
- RBAC, menor privilégio e MFA para operações sensíveis.
- Perfis: administrador, financeiro, contador, auditor, sócio, operador fiscal, agente IA.
- Integração com identidade do Hub Central; acesso do contador exclusivamente autorizado.
- TLS, criptografia em repouso, cofre de segredos, certificados protegidos e rotação.
- Nunca armazenar credenciais, certificados, CPFs reais, extratos, XMLs privados ou declarações no Git.
- Documentos privados, URLs temporários e controles de upload; validar XML de forma segura.
- Auditoria de leitura sensível, alterações e aprovações; evitar logs com segredos.
- Segregação entre execução e revisão; proteção contra alteração de logs.
- Backups criptografados, testes de restauração e plano de continuidade.
- LGPD: inventário, finalidade, base legal, minimização, direitos, retenção e descarte; conciliar deveres fiscais de guarda.
- Não depender exclusivamente do Hub Shield; integrar eventos de segurança e alertas preservando o isolamento.
- Definir objetivos de recuperação e disponibilidade após avaliação da infraestrutura.

## 17. Testes, qualidade e liberação

| Categoria | Testes mínimos |
|---|---|
| Contabilidade | Débitos = créditos; estornos, fechamento, reabertura autorizada |
| MEI | Limites, proporcionalidade, desenquadramento e impedimentos |
| Simples | Anexos, faixas, Fator R, início de atividade, segregação |
| Presumido | Atividades distintas, bases, retenções e adicionais |
| Real | Adições, exclusões, compensações, estimativas |
| Reforma | Regras que mudam por competência e transição |
| Financeiro | Taxas, estornos, recebimentos agrupados, eventos duplicados |
| Sócios | Pró-labore, dividendos, aportes, empréstimos e reembolsos |
| Créditos | Elegibilidade, saldo, prazo e uso duplicado |
| Documentos | XML inválido, schemas antigos/novos, importação |
| Obrigações | Vencimentos, retificação, recibos, falhas |
| Segurança | Isolamento entre empresas e PF/PJ, permissões e auditoria |
| Integrações | Timeout, indisponibilidade, retry, duplicidade e homologação |
| IA futura | Fonte correta, acesso restrito, resposta inconclusiva e ferramentas |

Usar testes unitários, integração, regressão, segurança e golden cases. Casos de referência devem ter resultados independentes da própria fórmula (exemplos oficiais, validadores, sistemas e revisão de profissional habilitado). Testar fronteiras, arredondamento, mudança de vigência, falta de dados e situações excepcionais.

Critério de liberação de cada regra:
- [ ] Fonte oficial e artigo cadastrados.
- [ ] Vigência e aplicabilidade confirmadas.
- [ ] Algoritmo, entradas, saídas e exceções documentados.
- [ ] Casos independentes e resultados esperados registrados.
- [ ] Precisão e arredondamento validados.
- [ ] Revisão profissional registrada quando aplicável.
- [ ] Análise de impacto e histórico de versão preservados.
- [ ] Regressões aprovadas.
- [ ] Status de produção explícito, sem simulações disfarçadas.

Não declarar um regime completo sem matriz de cobertura e validação efetiva. O software não tem habilitação profissional: as atividades reservadas, demonstrações ou declarações que exigirem profissional habilitado deverão ser supervisionadas e assinadas na forma aplicável.

## 18. Roadmap e critérios de aceitação

| Fase | Entregáveis | Gate |
|---|---|---|
| 0 — Fundação | Inventário do código, ADRs, documentação, fontes, matriz de dados e segurança | Arquitetura compatível com Hub Central; backlog priorizado |
| 1 — Contabilidade | Ledger, plano de contas, importação, conciliação, documentos e demonstrações | Testes de balanço, idempotência e isolamento |
| 2 — MEI/Simples | Regras, provisões, limites, alertas e apuração assistida | Casos independentes e revisão antes de uso real |
| 3 — Sócios e planejamento | PF/PJ, remuneração, cenários, projeções | Diagnósticos com evidências e estados de dados faltantes |
| 4 — Presumido/Real | Regras adicionadas progressivamente, créditos, ajustes | Cobertura por atividade e regime; homologação por regra |
| 5 — Documentos/obrigações | XML, arquivos, schemas, calendário e validadores | Testes nos layouts oficiais, sem envio automático |
| 6 — APIs | Ativação dos serviços efetivamente contratados | Credenciais, autorização, homologação e controles |
| 7 — IA | RAG, agente fiscal e Davinci | Avaliação de precisão, privacidade e limites de ferramentas |
| 8 — Maturidade | Auditoria, operação multiempresa e opção de comercialização | Validação técnica, fiscal, jurídica e de segurança |

### 18.1. Construir agora versus preparar

| Construir sem novas APIs pagas e sem IA | Preparar desativado ou pendente |
|---|---|
| Interface, banco, multiempresa, segurança, portal do contador | Open Finance automático |
| Contabilidade, importação, conciliação e relatórios | Serviços federais/estaduais/municipais dependentes de credenciais |
| Catálogo legal, coleta permitida, monitoramento e pesquisa textual | Transmissões fiscais oficiais |
| Regras, cálculos e simulações conforme validação | Contratação de fornecedores e certificados necessários |
| Alertas, obrigações, documentos e XML importado | Embeddings, pesquisa semântica e LLM |
| Candidatos a créditos e planejamento de sócios | Agente fiscal e conexão Davinci em produção |
| Geradores de arquivos conforme layouts oficiais | Integrações que exigem homologação externa |

## 19. Ordem mestre para o Codex

Use este documento inteiro como especificação de implementação. Execute a seguinte ordem:

1. Inspecione integralmente o repositório Hub Central: arquitetura, stack, módulos, autenticação, banco, design system, APIs, dados financeiros e mecanismos de auditoria. Liste dependências, incompatibilidades e oportunidades de reutilização.
2. Preserve funcionalidades existentes. Crie um plano de execução por fases, com ADRs, responsáveis, critérios de aceitação e matriz de cobertura. Não crie marcas separadas na navegação: tudo está em Hub Fiscal.
3. Crie a documentação em `docs/hub-fiscal/` e o catálogo em `knowledge/brazil-fiscal/`, adaptando paths ao repositório. Use este plano como MASTER-PLAN e desdobre os documentos especializados. Registre o que foi efetivamente pesquisado, obtido e validado.
4. Confirme as fontes oficiais da seção 3 e atualizações para competências relevantes. Catalogue manuais, esquemas, tabelas, versões, licenças e exemplos oficiais. Baixe apenas conteúdo permitido; mantenha manifesto e referência mesmo quando o arquivo integral não puder ser armazenado.
5. Implemente o banco, migrações, ledger, contratos internos, ingestão, importações, conciliação, documentos e auditoria. Integre dados dos módulos existentes sem duplicar a fonte de verdade.
6. Implemente o núcleo determinístico, o motor de regras, alertas, apurações, planejamento e créditos por ordem de dependências. Priorize os regimes efetivamente aplicáveis ao CNPJ e prepare todos os demais. Inclua histórico legal, arredondamento e memória de cálculo.
7. Implemente perfis de sócios e PF/PJ, patrimônio, remuneração, folha, simulações e diagnóstico permanente, com isolamento e revisão.
8. Crie contratos e adaptadores para obrigações e APIs governamentais e financeiras. Implemente mocks claramente rotulados, geradores e validadores de arquivos quando viáveis. Não transmitir documentos reais, contratar serviços ou realizar pagamentos; manter integrações futuras desativadas.
9. Prepare o agente fiscal e o Davinci por contratos REST/MCP e interfaces de busca, cálculo e revisão. Não introduza dependência obrigatória de modelos, embeddings ou provedores de IA.
10. Implemente segurança, testes, verificações de regressão, backups, manual de operação e relatório de validação. Não ativar regras fiscais não aprovadas. Não apresentar dados fictícios como reais.
11. Entregue por fase: diagnóstico do código, documentação, catálogo oficial, arquitetura, contratos, migrações, interface, motores, integrações internas, alertas, adaptadores, IA preparada, testes e manuais. Documente toda pendência com explicação e requisito para ativação.
12. Pare antes de qualquer ação irreversível, contratação, acesso não autorizado, transmissão oficial, pagamento, publicação de dados privados ou migração destrutiva. Solicite revisão humana quando faltar informação ou validação profissional.

## 20. Pendências reais antes de uso em produção

- Confirmar código, stack e infraestrutura atual do Hub Central.
- Obter cadastro real da empresa, CNAEs, regime, inscrições, atividades e histórico, por meios autorizados.
- Confirmar municípios/UFs de atuação, tipos de documentos e obrigações aplicáveis.
- Verificar requisitos, custos, prazos e credenciais dos serviços governamentais e financeiros.
- Baixar/catalogar manuais e validar versões de documentação.
- Confirmar cronograma e normas de 2027 e suas alterações.
- Validar cálculos, escrituração, planejamento, créditos e atividades reservadas com contador habilitado.
- Dimensionar armazenamento, segurança, backups e processamento.
- Manter relatório de cobertura, testes e status de cada integração/regime.

**Resultado esperado:** um sistema próprio que compreende os dados da Hub Symples, acompanha o presente, antecipa riscos, identifica oportunidades lícitas e simula futuras decisões. Seu núcleo opera sem IA e sem novos serviços pagos; o conhecimento, os dados estruturados e os contratos estarão prontos para integração progressiva quando essas dependências estiverem disponíveis.

**Limitação desta entrega:** este arquivo consolida o planejamento e as referências apresentados na conversa. Não constitui compilação integral da legislação brasileira, não inclui cópias oficiais dos manuais, não comprova a vigência atual de todos os links e não implica alteração do repositório, homologação das integrações ou validação profissional dos cálculos. Essas tarefas integram o backlog.
