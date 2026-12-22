#!/usr/bin/env bash
# Installs runlog from an up-to-date main, so a run never logs with code it is changing.
# Run it from the repo root or anywhere inside the repo.
set -euo pipefail

die() { echo "install.sh: $1" >&2; exit 1; }

root=$(git rev-parse --show-toplevel 2>/dev/null) || die "not inside a git repo"
cd "$root"

[ "$(git branch --show-current)" = "main" ] || die "not on main (on '$(git branch --show-current)'); switch to main first"
[ -z "$(git status --porcelain)" ] || die "the working tree is not clean; commit or stash first"
git fetch --quiet origin || die "git fetch origin failed"
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || die "HEAD is not origin/main; pull first"

bin_dir="${RUNLOG_BIN_DIR:-$HOME/.local/bin}"
mkdir -p "$bin_dir"
bin_dir=$(cd "$bin_dir" && pwd)
# bun writes a large temp file into its working folder, so build from a throwaway one.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
(cd "$tmp" && bun build --compile "$root/tools/runlog/src/cli.ts" --outfile "$bin_dir/runlog")
echo "installed runlog at $bin_dir/runlog from commit $(git rev-parse --short HEAD)"

case ":$PATH:" in
  *":$bin_dir:"*) ;;
  *) echo "warning: $bin_dir is not on PATH; add it so 'runlog' is found" >&2 ;;
esac
