# WebSocket compatibility client

English | [简体中文](./README.zh-CN.md)

`client.cjs` is bundled from [ws 8.23.2](https://github.com/websockets/ws/tree/8.23.2) and distributed under the [MIT License](./LICENSE). The bundle includes the client with optional native extensions disabled so the launcher can run directly with Node.js.

To update the bundle, run these commands in an empty temporary directory, then copy the generated `client.cjs` and `package/LICENSE` into this directory.

```sh
npm pack --ignore-scripts ws@8.23.2
tar -xzf ws-8.23.2.tgz
npm exec --yes --package=esbuild@0.28.2 -- esbuild package/lib/websocket.js \
  --bundle --platform=node --format=cjs --target=node20 --minify-syntax --legal-comments=none \
  --define:process.env.WS_NO_BUFFER_UTIL=true --define:process.env.WS_NO_UTF_8_VALIDATE=true \
  --outfile=client.cjs
```
