# WebSocket 兼容客户端

[English](./README.md) | 简体中文

`client.cjs` 来自 [ws 8.23.2](https://github.com/websockets/ws/tree/8.23.2)，按 [MIT 许可证](./LICENSE)分发。仅打包客户端，关闭可选原生扩展。用户启动选择器时无需运行 npm。

更新此文件时，可在空的临时目录中运行下面的命令，再把生成的 `client.cjs` 和 `package/LICENSE` 一起复制到本目录。

```sh
npm pack --ignore-scripts ws@8.23.2
tar -xzf ws-8.23.2.tgz
npm exec --yes --package=esbuild@0.28.2 -- esbuild package/lib/websocket.js \
  --bundle --platform=node --format=cjs --target=node20 --minify-syntax --legal-comments=none \
  --define:process.env.WS_NO_BUFFER_UTIL=true --define:process.env.WS_NO_UTF_8_VALIDATE=true \
  --outfile=client.cjs
```
