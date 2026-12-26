# Hub Central 38 · continuidade da operação

A tag retorno-pre-38.0 restaura o código anterior. Não desfaz gravações. Antes de voltar, sincronize a fila dos navegadores em uso e salve os dados necessários.

## Quando a rede cai

As gravações diretas compatíveis com o Firestore continuam com o cache persistente de múltiplas abas. O Hub não armazena respostas privadas indiscriminadamente em um cache HTTP. Uma tela que nunca foi carregada pode exigir internet.

A fila adicional do proprietário cobre DNA, produtos e meta de marca, validação do lançamento e custos por produto, origem e mês. A indicação de pendências aparece no topo. Em caso de falha de rede, o último formulário salvo para cada chave fica no armazenamento local do navegador, separado por organização e usuário. Não salve informações sensíveis no DNA. Não use essa função em dispositivo compartilhado. Limpar dados do site apaga a fila.

O painel tenta novamente ao abrir, ao reconectar e a cada minuto com a página visível e pendências. A entrega ocorre com a sessão autenticada. O servidor confere conta, organização e versão e reconhece reenvios pela chave do pedido. Conflitos e pedidos com mais de sete dias exigem revisão. Consulte os dados locais, reabra o cadastro atualizado e salve a versão desejada. Descartar remove só a cópia local. Não há reprodução automática de pagamentos, segredos, exclusões, publicações ou comandos de agentes.

## Lixeira e recuperação

Em /recovery abra Empresa ou Minhas notas e aparência. Além dos tipos anteriores, a empresa recupera leads excluídos individualmente, etiquetas, perfis de cliente ideal, criativos, lojas cadastradas por link, categorias financeiras, comissões e atendimentos. A empresa só pode recuperar registros de sua própria organização. A lista empresarial é restrita ao proprietário.

Para manter o bloqueio pessoal, bens, planejamento, regras, modelos e comprovantes são recuperados em Financeiro pessoal → Ferramentas → Lixeira pessoal. Os lançamentos continuam em Atividade. Ideias conservam o fluxo de recuperação de arquivos. Marcas são restauradas em Audiência → Arquivadas.

A retenção padrão é de 30 dias. A restauração preserva o identificador e recusa colisões. Não são copiados segredos, mensagens, alterações de acesso, distribuições financeiras protegidas ou eliminações técnicas em lote. Exclusões anteriores à integração não são reconstruídas. A operação de mover precisa da rede.

## Resultado do checkout próprio

Em Produtos, abra o produto em Contexto e detalhes → Passaporte → Rentabilidade por canal. Selecione o mês de pagamento em Brasília e informe cada custo, inclusive zero quando aplicável. Use Incluir canal para registrar investimento sem pedidos. Os registros são separados por produto, origem e mês. O resultado não substitui a contabilidade.

- Receita após estornos = bruto pago menos estornos parciais e devoluções integrais. Agrupamento pelo mês do pagamento original.
- Custos = taxa sobre bruto, imposto sobre receita após estornos, quantidade de pedidos multiplicada pelo custo unitário, mídia e outros custos mensais. Inclua frete e embalagem nos custos uma única vez. O valor dos pedidos já deve refletir descontos.
- Resultado = receita após estornos menos custos. A margem é o resultado dividido pela receita após estornos. Sem receita, o resultado ainda registra o gasto. Sem custos completos, o total fica oculto.
- A origem usa UTM e, na falta dela, o último toque anterior ao pagamento. Conflitos de identidade ficam separados. Pedidos sem data, inválidos, duplicados por pagamento ou em outra moeda não entram. Pedidos pendentes não são vendas.
- A amostra inicial lê até 200 pedidos. A ação de consulta ampliada lê até 5.001 documentos por produto e recusa o cálculo se exceder 5.000. Para históricos maiores, processe por partição na VPS. O E Commerce físico conserva as regras de estoque, devolução e comissão em Precificação.

## Evolução urbana

As vitrines das ofertas ativas evoluem após 1, 10, 50 e 200 vendas observadas. Jardineiras, luzes, pavimento adicional e cobertura verde indicam os marcos. A ficha do produto na cidade mostra o progresso. A contagem local soma os picos diários de cada produto, sem duplicar atualizações e sem reduzir a construção por reembolso posterior. Não recupera dias em que o painel ficou fechado. Até 3.000 produtos por usuário e organização, sem dados de comprador.

## VPS e IA

A verificação de migração integral em deploy/data-service/preflight30.mjs confere referências de launch32 e channelCosts38 a ofertas da mesma organização. Migre também o histórico de versões, as três coleções de recuperação, metadados de expiração, política e escopos pessoais. Não exporte a fila dos navegadores como dado do servidor. Preserve a validação de titularidade e o controle de versão ao trocar de banco.

Os cálculos puros estão em src/shared/channel38.ts e src/domains/nexus/office/growth38.ts. Uma futura tarefa na VPS pode usar os mesmos cálculos com pedidos completos deduplicados e os totais diários fechados por produto. Substitua a contagem local por totais oficiais, sem somá-los novamente. Antes de conectar agentes, autorize somente agregados necessários à marca. Nunca envie conteúdo de lixeiras, fila local, dados de clientes ou credenciais ao modelo. A versão atual não executa IA, não migra dados e não ativa serviços externos.
