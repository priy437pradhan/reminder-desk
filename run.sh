#!/bin/bash
# Starts Reminder desk with one command. If Node.js is missing or too old, a private copy
# is downloaded from nodejs.org into this folder. Nothing else on the computer is changed.
set -euo pipefail
cd "$(dirname "$0")"

good_node() {
  command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1 &&
    node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=19)?0:1)'
}

if ! good_node; then
  if [ ! -x .node/bin/node ]; then
    case "$(uname -s)" in Darwin) os=darwin ;; Linux) os=linux ;; *) echo "Please install Node.js 22 from https://nodejs.org and run: npm start"; exit 1 ;; esac
    case "$(uname -m)" in arm64|aarch64) cpu=arm64 ;; *) cpu=x64 ;; esac
    base=https://nodejs.org/dist/latest-v22.x
    echo "Downloading Node.js. This happens only the first time."
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/sums"
    file=$(awk -v end="-$os-$cpu.tar.gz" 'substr($2, length($2) - length(end) + 1) == end { print $2 }' "$tmp/sums")
    curl -fL --progress-bar "$base/$file" -o "$tmp/$file"
    if command -v shasum >/dev/null 2>&1; then sum="shasum -a 256"; else sum=sha256sum; fi
    (cd "$tmp" && grep " $file\$" sums | $sum -c - >/dev/null) || { echo "The Node.js download was damaged. Please run this again."; exit 1; }
    mkdir "$tmp/node" && tar -xzf "$tmp/$file" -C "$tmp/node" --strip-components 1
    rm -rf .node && mv "$tmp/node" .node
    rm -rf "$tmp"
  fi
  export PATH="$PWD/.node/bin:$PATH"
fi

case "${1:-}" in
  "") exec node scripts/start.mjs ;;
  phone|dev) exec node scripts/start.mjs "--$1" ;;
  test) exec node scripts/test.mjs ;;
  *) echo "Use: bash run.sh, bash run.sh phone, or bash run.sh dev"; exit 1 ;;
esac
