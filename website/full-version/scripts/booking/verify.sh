#!/usr/bin/env bash
set -euo pipefail
mode=${1:-integration}
if [[ $# -gt 0 ]]; then shift; fi
case "$mode" in
  review) unset CP_BOOKING_TEST_DATABASE_URL ;;
  integration|browser) ;;
  *) echo 'Expected integration, browser or review.' >&2; exit 1 ;;
esac

# PostgreSQL refuses to start under an unset macOS locale. C is enough for fixtures.
export LC_ALL="${LC_ALL:-C}"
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
    if [[ -n "${provider_pid:-}" ]]; then
      kill "$provider_pid" 2>/dev/null || true
      wait "$provider_pid" 2>/dev/null || true
    fi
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

export CP_RESTAURANT_REVIEW=1
# The review command binds to loopback. Tests opt in on their isolated server.
if [[ "$mode" != review ]]; then
  export CP_WELLNESS_REVIEW=1
  export CP_EXPANDED_REVIEW=1
fi
# Keys email hashes and access tokens for this run only. Never commit or reuse it.
if [[ "${CP_EXPANDED_REVIEW:-}" == 1 && -z "${CP_ACCESS_KEY:-}" ]]; then
  CP_ACCESS_KEY=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))')
  export CP_ACCESS_KEY
fi
# CI shares one transient PostgreSQL service. Each suite gets its own fresh
# schema so integration and browser tests never share reservations.
if [[ -z "${test_db_dir:-}" ]]; then
  scoped_url=$(node --input-type=module - <<'NODE'
import { randomBytes } from 'node:crypto';
const url = new URL(process.env.CP_BOOKING_TEST_DATABASE_URL);
url.searchParams.set('schema', 'restaurant_' + randomBytes(10).toString('hex'));
process.stdout.write(url.href);
NODE
)
  export CP_BOOKING_TEST_DATABASE_URL="$scoped_url"
fi
pnpm exec prisma migrate deploy
pnpm exec node --experimental-strip-types prisma/restaurant.ts
pnpm exec node --experimental-strip-types prisma/beauty.ts
if [[ "${CP_EXPANDED_REVIEW:-}" == 1 ]]; then
  pnpm exec node --experimental-strip-types prisma/expanded.ts
fi
if [[ "$mode" == browser ]]; then
  pnpm exec playwright test "$@"
  exit
elif [[ "$mode" == review ]]; then
  CP_PRIVATE_PROVIDER=review node scripts/booking/review-provider.mjs &
  provider_pid=$!
  if [[ "${CP_REVIEW_DEV:-}" == 1 ]]; then
    pnpm dev --hostname 127.0.0.1 -p "${CP_REVIEW_PORT:-3115}"
  else
    pnpm start -p "${CP_REVIEW_PORT:-3115}"
  fi
  exit
fi
pnpm exec node --experimental-strip-types prisma/seed.ts
# These cases use two real clients and database locks. Allow for shared runner
# scheduling delays without changing query or transaction timeouts.
pnpm exec vitest run tests/integration --no-file-parallelism --testTimeout=30000
