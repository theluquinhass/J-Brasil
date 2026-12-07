#!/usr/bin/env bash
# Sobe um Postgres descartável no Docker, aplica o stub do Supabase, as migrações e os testes de RLS.
# Uso: supabase/tests/run.sh   (ou PG_IMAGE=postgres:18-alpine supabase/tests/run.sh)
set -euo pipefail
cd "$(dirname "$0")/.."
IMAGE="${PG_IMAGE:-postgres:17-alpine}"
NAME="jbrasil-rls-test-$$"
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=postgres "$IMAGE" >/dev/null
trap 'docker stop "$NAME" >/dev/null' EXIT
until docker exec "$NAME" pg_isready -U postgres -q; do sleep 0.5; done
sleep 1
run() { docker exec -i "$NAME" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
run < tests/00_stub_supabase.sql
for f in migrations/*.sql; do echo "-> $f"; run < "$f"; done
for t in tests/*_test.sql; do
  echo "== $t"
  run < "$t" 2>&1 | sed -E 's/^(psql:<stdin>:[0-9]+: )?NOTICE:  /  /' | grep -v '^$'
done
