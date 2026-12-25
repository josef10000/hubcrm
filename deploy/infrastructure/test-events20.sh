#!/bin/sh
# Disposable isolated network. No published ports, volumes or live credentials.
set -eu
cd "$(dirname "$0")"
network="hub-events-test-$$"
docker network create --internal "$network" >/dev/null
id=''
cleanup(){
 if [ -n "$id" ]; then docker rm -fv "$id" >/dev/null; fi
 docker network rm "$network" >/dev/null
}
trap cleanup EXIT
id=$(docker run -d --network "$network" --network-alias db -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=hub postgres:17-alpine)
for i in $(seq 1 45);do
 if docker exec "$id" pg_isready -h 127.0.0.1 -U postgres -d hub >/dev/null;then break;fi
 sleep 1
done
cat ../data-service/schema.sql queue.sql | docker exec -i "$id" psql -q -U postgres -d hub -v ON_ERROR_STOP=1
docker exec "$id" sh -c 'mkdir -p /run/secrets; echo test-only >/run/secrets/app; echo test-only >/run/secrets/worker'
docker exec -i "$id" sh <roles.sh
tar cf - postgres.mjs events20.mjs events20.integration.mjs -C "$PWD/../data-service" node_modules token.mjs -C "$PWD/../../src/shared/operations" eventCatalog.ts |
 docker run --rm -i --network "$network" --read-only --tmpfs /tmp:mode=1777 --user node --cap-drop ALL node:22-alpine sh -ec 'cd /tmp; tar xf -; node --experimental-strip-types events20.integration.mjs'
