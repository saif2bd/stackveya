#!/usr/bin/env bash
# Runs every migration plus the permission scenario suites against a THROWAWAY
# PostgreSQL database (local or CI service container). Never point this at Supabase.
#   PGHOST/PGPORT/PGUSER/PGPASSWORD must reach a server where you may create databases.
set -euo pipefail
DB="${TEST_DB_NAME:-stackveya_policy_test}"
psql_q() { psql -v ON_ERROR_STOP=1 -q "$@"; }
total_pass=0; total_fail=0
# "automatic": older Supabase projects grant every new table to the API roles.
# "strict": new projects grant nothing, so each migration must GRANT what the app needs.
for mode in automatic strict; do
  flags=(); [ "$mode" = strict ] && flags=(-v strict_grants=1)
  echo "== $mode grants"
  psql_q -d postgres -c "drop database if exists $DB" -c "create database $DB"
  psql_q -d "$DB" ${flags[@]+"${flags[@]}"} -f supabase/tests/00_local_auth_stub.sql
  for f in supabase/migrations/*.sql supabase/seed/seed.sql; do
    echo "applying $f"; psql_q -d "$DB" -f "$f" >/dev/null
  done
  out=""
  for t in supabase/tests/0006_classroom_scenarios.sql supabase/tests/0007_project_types_scenarios.sql supabase/tests/0008_workspace_artifacts_scenarios.sql supabase/tests/0009_premium_scenarios.sql supabase/tests/0010_video_lessons_scenarios.sql supabase/tests/0011_grants_scenarios.sql supabase/tests/0012_hardening_scenarios.sql supabase/tests/0005_rls_scenarios.sql; do
    out+=$(psql -q -d "$DB" -f "$t" 2>&1 | grep -E "PASS|FAIL|ERROR" | sed 's/^.*NOTICE:  //')$'\n'
  done
  out=$(sed '/^$/d' <<<"$out")
  echo "$out"
  pass=$(grep -c "^PASS" <<<"$out" || true); fail=$(grep -cE "^FAIL|ERROR" <<<"$out" || true)
  echo "Policy scenarios ($mode grants): $pass passed, $fail failed"
  total_pass=$((total_pass + pass)); total_fail=$((total_fail + fail))
  psql_q -d postgres -c "drop database $DB"
done
echo "Policy scenarios: $total_pass passed, $total_fail failed"
[ "$total_fail" -eq 0 ] && [ "$total_pass" -gt 0 ]
