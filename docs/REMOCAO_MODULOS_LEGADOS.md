# Remoção das áreas de funcionários e contratos

O Hub Central é uma operação individual do proprietário com agentes de IA. Foram removidos os módulos de gestão de pessoas/equipe, perfil de funcionário, ponto e expediente, férias/ausências, PDI, feedbacks e mural de elogios, inventário de equipamentos de funcionários, pesquisas eNPS, ouvidoria interna e contratos digitais. Também saíram a API de equipe, convites, e-mails internos e aniversários no cron diário.

A limpeza remove arquivos, imports, rotas, opções de menu, busca de comandos e preferências antigas. Não usa uma opção para esconder módulos de equipe. A disponibilidade do chat é independente de ponto. O antigo link de perfil leva às configurações da conta; os demais endereços removidos caem no início do Hub.

Agenda mantém cobranças, entregas e feriados. O Workspace mantém a biblioteca e as metas pessoais; trilhas de onboarding e clubes de leitura por departamento foram removidos, incluindo suas sincronizações de equipe. Office, agentes, chat, Studio, financeiro pessoal e empresarial, investimentos, Asaas, transferências bancárias, checkout e suporte permanecem.

Registros históricos não foram apagados do Firestore. As coleções descontinuadas de RH aceitam somente leitura pelo proprietário e bloqueiam novas gravações; convites de equipe estão bloqueados. Essa regra não se aplica aos ativos de investimento nem aos espaços compartilhados do financeiro pessoal.

Novos módulos devem seguir o guia de modularidade e o plano de infraestrutura. Não reintroduzir rotinas de funcionários ou dependências do antigo domínio `people`.
