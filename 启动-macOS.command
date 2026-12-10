#!/bin/zsh
cd -- "${0:A:h}" || exit 1
# Finder may start Terminal without Homebrew or the version manager on PATH.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if command -v fnm >/dev/null 2>&1; then
  eval "$(fnm env --shell zsh)"
  if [[ -f .node-version ]]; then fnm use || exit 1; else fnm use default || exit 1; fi
fi
if ! command -v node >/dev/null; then
  print "请先安装 Node.js 22.4 或更新版本，再运行此脚本。"
  read -k 1 '?按任意键关闭。'; exit 1
fi
node ./launch.mjs
rc=$?
if (( rc != 0 )) && [[ -t 0 ]]; then read -k 1 '?按任意键关闭。'; fi
exit $rc
