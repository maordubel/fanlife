#!/bin/bash
# The tests a change touches (runs in the Precheck workflow): everything that imports a changed file, every test that names
# one (it reads it as text), and the ones that start a script of their own. $1 = part, as 2/4.
set -uo pipefail
git fetch -q --depth=1 origin main
F=$(git diff --name-only --diff-filter=d FETCH_HEAD HEAD | grep -v '^public/')
CODE=$(echo "$F" | grep -E '\.(ts|tsx|json|mjs|cjs)$')
NAMED=$(for f in $F; do grep -rlF -- "$f" tests --include='*.test.ts' --include='*.test.tsx'; done | sort -u)
echo "$F" | grep -qE '^(lib/life/hood|lib/clubs/life|scripts/life|content)/' && NAMED="$NAMED tests/life-watch.test.ts tests/life-dev-tools.test.ts"
# data feeds built files (the match master, the ledgers): the tests that hold a built file to its source name neither
echo "$F" | grep -qE '^(content|data|scripts)/' && NAMED="$NAMED $(grep -rlE 'stale|byte for byte' tests --include='*.test.ts' | tr '\n' ' ')"
# house rules that walk the source tree (guards, brand, i18n) name no file and import none, so a new component slipped past them
echo "$F" | grep -qE '^(app|components|lib)/' && NAMED="$NAMED $(grep -lE 'readdirSync|globSync|ls-files|walk\(' tests/*.test.ts | xargs grep -lE "['\"\`(]\.?/?(app|components|lib)['\"\`/]" | tr '\n' ' ')"
[ -z "$CODE$NAMED" ] && { echo 'no code changed'; exit 0; }
echo "$F" | head -80
npx vitest related --run --passWithNoTests --shard="$1" $CODE $NAMED
