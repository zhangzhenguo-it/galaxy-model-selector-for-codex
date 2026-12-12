#!/bin/zsh
cd -- "${0:A:h}" || exit 1
# Keep the active Node first; Finder may omit common installer paths.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null; then
  print "Install Node.js 20.0.0 or later, then run this file again."
  if [[ -t 0 ]]; then read -k 1 '?Press any key to close.'; fi
  exit 1
fi
node ./launch.mjs "$@"
rc=$?
if (( rc != 0 )) && [[ -t 0 ]]; then read -k 1 '?Press any key to close.'; fi
exit $rc
