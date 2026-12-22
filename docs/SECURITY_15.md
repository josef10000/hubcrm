# Segurança da conta · Hub Central 15

## Controles locais

Abra Configurações → Segurança da conta. O encerramento por inatividade vem desligado para preservar o comportamento existente. O usuário escolhe 5, 15, 30, 60 ou 120 minutos por navegador e conta. As guias autenticadas da mesma origem compartilham o horário da última interação no armazenamento local. O Hub verifica novamente o prazo ao retomar a guia. A opção encerra o acesso do Firebase e pode descartar alterações não salvas. Não equivale a uma política obrigatória de sessão do servidor. A TV independente não mantém a sessão ativa.

## Histórico e revogação

A ação autenticada `my-access` usa o UID, provedor e instante de autenticação verificados por Firebase Admin. O cliente não indica a conta consultada. Requisições usam a proteção de acesso do Hub e respostas privadas sem cache. O servidor mantém até 12 registros por usuário em `hubAccountAccess/{uid}`, sem endereço IP, identificador de hardware, senha, token ou agente do navegador bruto nesse documento. Somente o backend acessa a coleção, fora dos caminhos liberados nas regras do Firestore.

O histórico mostra autenticações observadas pelo aplicativo, inclusive eventuais reautenticações. Dispositivos são estimados e o registro depende de conectividade e armazenamento local. Dois logins no mesmo segundo pelo mesmo provedor podem coincidir. Não existe consulta periódica ao banco. A revogação em contas com senha exige autenticação recente e invalida os tokens de renovação da conta inteira. O navegador atual tenta renovar o acesso para contas sem segundo fator. Com segundo fator é necessário entrar novamente. Outros serviços podem aceitar tokens já emitidos até a expiração, tipicamente em até uma hora. Não há revogação seletiva por dispositivo.

## Ativação opcional de TOTP

1. Em homologação, habilite Firebase Authentication with Identity Platform e TOTP no projeto de autenticação. Revise custos, permissões, domínios e política de recuperação por administrador. Garanta que a conta de teste tem e-mail verificado e um autenticador com recuperação segura.
2. Defina a variável pública de compilação `VITE_HUB_TOTP=true` e gere nova versão. Essa chave apenas habilita o formulário. Não armazene segredos no Vite. O cadastro solicita login recente e usa as APIs oficiais do Firebase. A chave manual fica no estado temporário do formulário até cancelamento, sucesso, privacidade ou expiração. Não faça capturas de tela durante o cadastro.
3. Valide com conta de teste o cadastro, rejeição de código inválido, entrada por senha e Google vinculado, alteração de privacidade, encerramento e recuperação administrativa. Repita em navegador separado. Só então habilite o cadastro em produção.
4. Desligar a variável remove o cadastro, mas mantém o desafio de login de quem já ativou TOTP. Não reverta o código para uma versão sem suporte ao desafio enquanto existirem contas com TOTP. A remoção do fator precisa seguir o processo de recuperação do administrador Firebase.

O fluxo suporta o primeiro fator TOTP cadastrado. Não habilite SMS ou múltiplos autenticadores para esta interface. Contas vinculadas ao Google podem gerenciar passkeys no próprio Google. A senha do Hub não é substituída por uma passkey nativa. Estas opções dependem do provedor de identidade e não da VPS.

## Validação

A suíte local testa o prazo de inatividade, normalização do intervalo, minimização e deduplicação dos registros. A verificação de sessão do backend confere revogação via Firebase Admin. A validação de TOTP real e revogação entre dispositivos exige um projeto configurado. Antes da ativação, revise as credenciais e faça a rotação de qualquer token compartilhado em texto claro.
