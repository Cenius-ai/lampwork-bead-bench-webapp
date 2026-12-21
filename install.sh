#!/usr/bin/env bash
#
# Lampwork Bead Bench — setup.
#
# Runs as an unprivileged user, installs nothing system-wide, and exits.
# The app imports only Deno built-ins and local files, so there is no package
# manager step and no network access is needed at install or run time.
#
set -eu
cd "$(dirname "$0")"

if ! command -v deno >/dev/null 2>&1; then
  echo "Deno 2 is required but was not found on PATH." >&2
  echo "Install Deno 2 with your operating system's package manager or the" >&2
  echo "signed release from https://deno.com/#install, then re-run this script." >&2
  exit 1
fi

echo "==> Deno $(deno --version | head -n 1)"
echo "==> Type-checking the app and its tests"
deno check main.ts src/seed_cli.ts tests/

echo "==> Creating the local data file and seeding the demo bench"
deno task seed

cat <<'EOF'

Setup complete. Nothing else to install.

Start the bench with:

    deno task start

Then open http://localhost:8000 and sign in with the demo account printed on the
login card: cenius@cenius.ai / cenius
EOF
