# 🔌 HubCRM API Reference (v8.4.0)

Documentação técnica dos endpoints serverless do HubCRM.

## 🔐 Autenticação
A maioria dos endpoints exige um Firebase ID Token no header.
```http
Authorization: Bearer <ID_TOKEN>
```

---

## 👥 Team & People (`/api/team_handler`)
Gerencia a estrutura da equipe e permissões.
- `GET ?action=list`: Lista membros e convites.
- `POST ?action=invite`: Envia convite por e-mail.
- `POST ?action=update-role`: Atualiza cargo de um membro.
- `POST ?action=remove`: Remove membro e seus dados.

## 💳 Financeiro & Asaas (`/api/asaas_handler`)
Integração com gateway de pagamentos.
- `GET ?action=customers`: Lista clientes no Asaas.
- `POST ?action=create-customer`: Registra cliente.
- `POST ?action=subscriptions`: Gerencia assinaturas recorrentes.
- `POST ?action=payment-links`: Gera links de checkout parcelados.

## 🛍️ Checkout Público (`/api/public_checkout`)
Endpoint público para processar compras com uma oferta ativa.
- Requer `orgId` e dados do comprador com `offerId` ativo.
- Registra o pedido no Firestore e cria a cobrança no Asaas.

## 🚫 Portal do Cliente
O portal de clientes foi descontinuado. As antigas rotas `/portal/*`, `/onboarding/*` e `/api/portal_handler` não autenticam nem expõem dados e respondem com redirecionamento ou `410 Gone`.

O checkout público de produtos continua disponível em `/checkout/:orgId` e `/api/public_checkout`. Páginas de pagamento de faturas são fluxos de checkout individuais e não dão acesso ao CRM.

---

## 🪝 Webhooks (`/api/asaas_webhook`)
O sistema processa automaticamente eventos do Asaas:
- `PAYMENT_CREATED`: Sincroniza `invoiceUrl`.
- `PAYMENT_RECEIVED`: Atualiza `paymentStatus` e calcula `nextDueDate`.
- `PAYMENT_OVERDUE`: Marca inadimplência automática.

## ⚡ Infraestrutura & Resiliência
- **Rate Limit:** 60 req/min via Upstash Redis.
- **Validation:** Todos os inputs são validados via **Zod schemas**.
- **Logging:** Erros e atividades críticas são reportados ao **Axiom**.

## 🛡️ Site Shield (`/api/site-shield` & `/api/site-status`)
Mecanismo de bloqueio automático para sites de clientes suspensos ou inadimplentes por mais de 10 dias.
- `GET /api/site-shield`: Retorna o script JS universal de verificação. Ele normaliza o hostname em execução e faz uma consulta rápida à API do CRM.
- `GET /api/site-status?domain=<domain>`: Endpoint público (CORS-enabled) que valida as condições contábeis de um cliente.
  - Verifica o status do cliente no Firestore.
  - Se inadimplente ou vencido por mais de 10 dias, retorna `{ suspended: true, message: 'Assinatura com pendências financeiras pendentes.' }`.
  - Se cancelado, retorna `{ suspended: true, message: 'Esta assinatura foi cancelada.' }`.
  - Caso contrário, retorna `{ suspended: false }`.

---
*Hub Central © 2026 — Engenharia de Software Enterprise.*
