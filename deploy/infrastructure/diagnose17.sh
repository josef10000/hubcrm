#!/bin/sh
set -eu
cd "$(dirname "$0")"
stack(){
 docker compose -f compose.yaml -f observe14.yaml -f observe17.yaml --profile queue --profile search "$@"
}
stack config --quiet
stack exec -T valkey sh -ec 'export VALKEYCLI_AUTH=$(awk "/^requirepass/ {print \$2}" /run/secrets/valkey_config)
key="hub:health:$(date +%s):$$"
test "$(valkey-cli ping)" = PONG
test "$(valkey-cli SET "$key" 1 EX 30 NX)" = OK
test "$(valkey-cli GET "$key")" = 1
valkey-cli DEL "$key" >/dev/null'
stack run --rm -T --no-deps search-client node /app/search.mjs health
stack exec -T api node --input-type=module <<'JS'
for(const url of ['http://logs:3100/ready','http://traces:3200/ready','http://metrics:9090/-/ready','http://collector:9464/metrics','http://dashboards:3000/api/health']){
 const response=await fetch(url,{signal:AbortSignal.timeout(5000),redirect:'error'})
 if(!response.ok)throw Error(new URL(url).hostname+' indisponível')
 await response.body?.cancel()
 console.log(new URL(url).hostname,'ok')
}
JS
