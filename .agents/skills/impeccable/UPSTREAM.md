# Origem

Skill instalada com `impeccable@4.12.1`, provider Codex, `--project --no-hooks`.
Repositório: https://github.com/pbakaus/impeccable (Apache-2.0).
Referência de consulta: e133001fee028d577d3640aecc107f4d6805cf34.
Engine fixado pelo launcher em `scripts/VERSION`, com checksums incluídos.

Sem alterações semânticas no código distribuído. Espaços finais de três documentos
foram normalizados; o launcher Windows é normalizado no Git e usa CRLF no checkout. Este registro e a licença foram adicionados
para preservar a origem. O launcher usa `IMPECCABLE_HOME` para seu cache; nosso
`npm run design:audit` usa um diretório temporário por padrão. A primeira execução
pode baixar o engine e requer acesso à rede. Não habilitar live mode ou hooks
automaticamente; a identidade em `/DESIGN.md` prevalece sobre heurísticas genéricas.
