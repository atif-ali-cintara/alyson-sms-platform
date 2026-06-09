#!/bin/bash
# Create the GitHub repo and push (requires GitHub CLI: https://cli.github.com)
set -euo pipefail
cd "$(dirname "$0")/.."

REPO_NAME="${1:-alyson-sms-platform}"

if ! command -v gh &>/dev/null; then
  echo "Install GitHub CLI first: https://cli.github.com"
  echo "Then run: gh auth login"
  exit 1
fi

gh repo create "$REPO_NAME" --public --source=. --remote=origin --push --description "Unified Alyson SMS platform — all products in one place"
echo "Done: https://github.com/$(gh api user -q .login)/$REPO_NAME"
