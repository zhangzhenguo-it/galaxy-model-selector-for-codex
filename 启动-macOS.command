#!/bin/zsh
cd -- "${0:A:h}" || exit 1
# Keep the active Node first; Finder may omit common installer paths.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null; then
  print "请先安装 Node.js 20.0.0 或更新版本，再运行此脚本。"
  if [[ -t 0 ]]; then read -k 1 '?按任意键关闭。'; fi
  exit 1
fi
node ./launch.mjs
rc=$?
if (( rc != 0 )) && [[ -t 0 ]]; then read -k 1 '?按任意键关闭。'; fi
exit $rc
