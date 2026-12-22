# Usar o Hub Secrets em outro sistema

Cadastre a credencial pelo [Hub Secrets](./HUB_SECRETS.md). Autorize só o agente e as ações necessárias. Para um serviço independente, escolha **Sistema externo**. Crie uma chave virtual com validade curta para cada instalação. Guarde o valor exibido uma única vez no gerenciador de segredos do serviço de destino. Quem possui essa chave pode usar todas as capacidades atribuídas a ela até o vencimento ou a revogação.

## Contrato direto

O servidor do seu sistema chama `POST /api/system_handler?action=operations&op=secret-use` no domínio HTTPS do Hub. Envie `Content-Type: application/json` e `Authorization: Bearer <chave virtual>`. Use somente em processos de servidor confiáveis. Nunca envie a credencial do provedor nessa requisição. O Hub decide o destino com base na permissão concedida.

Exemplo em JavaScript para o servidor do consumidor, com chave virtual recebida de um gerenciador de segredos e endereço fixo.

```js
async function listarModelos(orgId, chaveVirtual) {
  const response = await fetch(
    'https://hubcrm.hubsymples.com.br/api/system_handler?action=operations&op=secret-use',
    {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + chaveVirtual
      },
      body: JSON.stringify({ orgId, capability: 'models', input: {} }),
      signal: AbortSignal.timeout(45_000)
    }
  )
  if (!response.ok) throw new Error('Verifique a integração no Hub Secrets')
  const { result } = await response.json()
  return result.models
}
```

| Provedor | Capacidades | Dados em `result` para a consulta |
| --- | --- | --- |
| OpenAI | `models`, `chat` | `models` com `gpt-4.1-mini` |
| OpenRouter | `models`, `chat` | `models` com `openai/gpt-4.1-mini` |
| Anthropic | `models`, `chat` | `models` com `claude-haiku-4-5-20251001` |
| Cloudflare | `verify` | `active` para token de usuário ativo |
| GitHub | `repos` | `repos` com nome e indicador privado de até 30 repositórios próprios atualizados recentemente |
| Vercel | `projects` | `projects` com os nomes de até 30 projetos acessíveis no escopo padrão |

Em consultas, envie `input: {}`. O teste de OpenRouter valida a chave. O acesso efetivo ao modelo depende de permissões, saldo e disponibilidade. O teste não faz uma geração paga. Escolha API Key, Bearer ou OAuth e use tokens simples, entre 8 e 4.096 caracteres ASCII imprimíveis sem espaços, sem prefixo Bearer. O campo OAuth guarda um token já emitido, sem renovação automática. Os demais serviços do catálogo ficam disponíveis para guarda protegida até receberem conectores específicos.

### Geração de texto

Envie este corpo com o modelo correspondente à credencial. As mensagens são enviadas ao provedor. Não inclua senhas ou dados sensíveis.

```json
{
  "orgId": "MINHA_ORGANIZACAO",
  "capability": "chat",
  "input": {
    "model": "gpt-4.1-mini",
    "messages": [
      { "role": "user", "content": "Resuma os objetivos do projeto em duas frases." }
    ],
    "max_tokens": 128
  }
}
```

Uma mensagem inicial de sistema é opcional. Alterne `user` e `assistant`, terminando em `user`. Até 32 mensagens, 24.576 bytes de texto UTF-8 e 1 a 2.048 tokens de saída, com padrão de 512. A resposta traz `result.model`, `result.text`, `result.stop` (stop ou length), `result.usage.input`, `result.usage.output` e `costMicros` na raiz.

O Hub reserva um limite conservador antes de gerar. O custo em milionésimos de dólar é uma estimativa por tokens, ou o valor informado pelo OpenRouter quando disponível. As tarifas em `api/_operations/providers18.ts` precisam ser revisadas quando os provedores mudarem preços ou modelos. Confira também as faturas e configure limites diretamente no provedor. Se houver falha após o envio, verifique o histórico antes de repetir. Repetir pode cobrar em duplicidade.

## Validação e manutenção

1. Comece por uma consulta autorizada. Confirme o registro no painel.
2. Tente uma ação sem permissão e confira se foi recusada. Revogue a chave virtual e repita a consulta inicial.
3. Ao trocar a credencial principal, valide a nova, emita novas chaves virtuais e revogue a antiga também no provedor.
4. Para adicionar um conector, defina a capacidade em `src/shared/operations/secrets18.ts` e o destino fixo em `api/_operations/providers18.ts`. Valide entrada e saída, custos, redirecionamentos, erros e tentativas de refletir o segredo. Atualize os testes antes de liberar.

Para clientes compatíveis com APIs de texto OpenAI e Anthropic, consulte [Ponte da VPS](./VPS_SECRETS18.md).
