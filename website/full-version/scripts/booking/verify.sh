#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${CP_BOOKING_TEST_DATABASE_URL:-}" ]]; then
  if command -v pg_config >/dev/null; then PATH="$(pg_config --bindir):$PATH"; fi
  for command in initdb pg_ctl createdb; do
    if ! command -v "$command" >/dev/null; then
      printf 'Install local PostgreSQL tools or supply an isolated CP_BOOKING_TEST_DATABASE_URL. Missing %s.\n' "$command" >&2
      exit 1
    fi
  done
  test_db_dir=$(mktemp -d /tmp/coinparadis-phase4.XXXXXXXX)
  cleanup() {
    pg_ctl -D "$test_db_dir/data" -m immediate -w stop >/dev/null 2>&1 || true
    rm -rf -- "$test_db_dir"
  }
  trap cleanup EXIT
  chmod 700 "$test_db_dir"
  # Auth is open only on this private Unix socket directory. No TCP listener.
  initdb -D "$test_db_dir/data" -U cp_phase4 --auth-local=trust --auth-host=reject --locale=C >/dev/null
  pg_ctl -D "$test_db_dir/data" -l "$test_db_dir/postgres.log" -o "-h '' -k '$test_db_dir'" -w start >/dev/null
  createdb -h "$test_db_dir" -U cp_phase4 coinparadis_phase4
  socket=$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$test_db_dir")
  export CP_BOOKING_TEST_DATABASE_URL="postgresql://cp_phase4@localhost/coinparadis_phase4?host=$socket"
fi

node --input-type=module - <<'NODE'
const url = new URL(process.env.CP_BOOKING_TEST_DATABASE_URL);
if (url.protocol !== 'postgresql:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.pathname !== '/coinparadis_phase4' || url.username !== 'cp_phase4') {
  throw new Error('Booking checks require the dedicated local coinparadis_phase4 test database and cp_phase4 role.');
}
NODE

pnpm exec prisma migrate deploy
pnpm exec node --experimental-strip-types prisma/seed.ts
# These cases use two real clients and database locks. Allow for shared runner
# scheduling delays without changing query or transaction timeouts.
pnpm exec vitest run tests/integration --testTimeout=30000
