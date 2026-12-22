# Hub Central 15.0

A tag `retorno-pre-hub-central-15.0` aponta para `6279cd4`. Ela recupera os arquivos anteriores à versão 15. Preserve uma cópia dos dados e recupere os itens necessários da lixeira antes de reverter o código. A versão anterior não lê essa lixeira. Antes de voltar, verifique também contas que passaram a usar TOTP e credenciais de integração.

## Roteiro de uso e validação

| Entrega | Como verificar | Limite |
|---|---|---|
| 1. Segurança | Em Configurações, abra Segurança da conta. Confira acessos, inatividade e revogação. | O histórico é limitado. TOTP requer ativação no Firebase. Passkeys são administradas pelo provedor Google. Consulte [Segurança](SECURITY_15.md). |
| 2. Desempenho | Abra uma rota protegida sem sessão. A entrada carrega o login e adia a camada de dados até autenticar. | O orçamento de acesso é 350 mil bytes gzip. O teto do conjunto autenticado continua em 465 mil. Renderização de módulos e métricas reais de uso são medidas separadamente. |
| 3. DNA do produto | Central de negócios → DNA do produto. Escolha uma oferta ou um produto físico, ou entre pelo catálogo. | Só vínculos e históricos disponíveis são mostrados. |
| 4. Qualidade dos dados | Central de negócios → Qualidade dos dados. Inspecione a origem da pontuação e abra o cadastro. | A auditoria examina até 500 registros por fonte. Revise os possíveis duplicados antes de corrigi-los. |
| 5. Recuperação | Procure Lixeira com Ctrl+K. Exclua um cenário de teste salvo e restaure-o. | A lixeira cobre 14 tipos a partir desta versão. Retenção de 7 a 90 dias. A limpeza ocorre sob consulta. Automação contínua via TTL exige configuração no banco. Ideias e Financeiro Pessoal conservam os fluxos próprios. Desfazer e refazer guardam até 40 estados nos editores de cenários, experimentos e automações. |
| 6. Ambiente de testes | Central de negócios → Ambiente de testes. Compare um pico de tráfego com uma interrupção da integração. | O modelo usa contagens agregadas, regras locais e estoque fictício. Os dez últimos cenários ficam em memória até sair. Não é uma réplica dos serviços de produção. |
| 7. Meu dia | Use Meu espaço → Meu dia ou a Central de negócios. Revise recebimentos, agenda, pendências e despesas. | Metas vêm do Conselho no mesmo navegador. Os períodos seguem Brasília. Em Meu espaço, retome a última tela. |
| 8. Comandos | Pressione Ctrl+K ou ⌘K. Experimente “Ver vendas de ontem”, “Abrir estoque”, “Mostrar despesas acima de R$ 500” ou “Abrir o funil do Café”. | Regras predefinidas. O último comando precisa de uma oferta com funil vinculado. |
| 9. Simulador | Central de negócios → Simulador → Monte Carlo. Ajuste mídia, reinvestimento, lançamentos e crises. | Mil trajetórias reproduzíveis, com variação uniforme da conversão. Reinvestimento usa o lucro positivo no mês seguinte. O cálculo é feito em worker e não grava despesas. |
| 10. Monitores | Expanda Meu espaço. Abra a tela atual, Office, vendas ou TV em outra guia e mova a guia para a tela desejada. | A URL retém apenas destinos e filtros de navegação permitidos. As guias autenticadas sinalizam alterações de consulta sem transmitir registros. A TV permanece isolada. A ativação de privacidade protege as outras guias da conta. |
| 11. Ambientes | No Office, percorra os 45 locais do seletor. A TV oferece mais sete locais exclusivos. | Iluminação e sombras compartilhadas, filas e gestos em estações. Os dez ambientes recentes receberam trabalho individual. As ações variam conforme o equipamento. |
| 12. Vida social | Observe uma dupla na TV e retorne nos dias seguintes usando o mesmo perfil de navegador. | As histórias em capítulos e vínculos dependem do armazenamento local. Os moradores virtuais não têm acesso às contas ou às tarefas. |
| 13. Cidade e câmera | Abra Hub City TV em outra guia. Observe a programação por horário e clima, circulação, transporte escolar, feiras e shows. | A câmera panorâmica fixa continua separada da direção automática. A simulação não usa tokens. |
| 14. Laboratório | Integrações e agentes → Laboratório. Compare duas respostas locais no conjunto de oito situações. | O ensaio de um modelo real exige agente habilitado, orçamento, gateway e autorização. O laboratório não injeta a memória pessoal. |
| 15. VPS e IA | Integrações e agentes → Instalação → Configurar VPS com AI Memory do Akita. | Consulte [Ativação da VPS](VPS_15.md) e [AI Memory](AI_MEMORY.md). A configuração prepara a conexão em homologação. Pareamento, credenciais, aprovação do conteúdo e liberação são etapas explícitas. |

## Segurança operacional

Não use segredos de produção nos ensaios. Mantenha o serviço de memória em rede privada e a credencial administrativa fora do gateway. Ao ativar o Akita, confira a identificação do proprietário, os agentes permitidos, uma página aprovada e uma consulta sem autorização. Mantenha a fila pausada durante o pareamento. Compare origem e destino antes de migrar qualquer coleção. A reversão não restaura automaticamente dados excluídos, permissões ou serviços externos.
