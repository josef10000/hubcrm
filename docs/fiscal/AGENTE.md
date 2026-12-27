# Agente financeiro

A consulta reutiliza finance.read, autorizada pelo proprietário em dois lugares. Habilite a ferramenta no agente em Integrações e agentes. Em Financeiro → Hub Fiscal → Agente financeiro, conceda acesso à competência específica. Sem a segunda permissão, o servidor recusa a consulta. Revogar o acesso impede leituras futuras. Use apenas sessão interna direta. Nunca envie documentos privados pelo chat.

A entrada é o ID CNPJ_AAAA-MM. A resposta é uma projeção com resultado, caixa, reserva em centavos, fechamento, pendências e quantidade de documentos faltantes. O agente não recebe XMLs, nomes dos sócios, bases detalhadas, chaves ou notas pessoais. Não pode alterar cadastro, aprovar fechamento, alterar regras, registrar crédito, transmitir ou pagar. As conferências locais usam regras sem tokens.

Para a VPS, configure o gateway de operações existente em homologação. Não forneça credenciais de banco ao modelo. Os adaptadores de consulta fiscal em deploy/operations-gateway/fiscal78.mjs precisam de provedor habilitado, aprovação explícita, autorização de escopo por referência e auditoria. Somente consulta, conferência e recibo são aceitos. Cada provedor ainda precisa de cliente específico, identidade da empresa, permissões e testes de contrato. Não há emissão ou transmissão automática.

Mantenha a IA desligada até validar isolamento, expiração, revogação, minimização e precisão. Caso se use AI Memory do Akita, use o gateway existente apenas para resumos sanitizados aprovados. Antes de permitir explicações legais, exija citação, vigência, enquadramento e resposta de dados insuficientes. Não transferir dados PF para o contexto PJ.
