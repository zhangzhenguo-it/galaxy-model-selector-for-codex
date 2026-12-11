# Galaxy Model Selector architecture

English | [简体中文](./ARCHITECTURE.zh-CN.md)

Node.js launches the desktop client, reads local configuration, and sends a page script. The selector runs inside the Codex chat page and uses the active chat's native controls for the model catalog, available options, and selection callbacks.

| File | Role |
| --- | --- |
| `launch-macos.command`, `launch-windows.cmd` | Change to the script directory and run the Node launcher. |
| `launch.mjs` | Locate the desktop app, validate prices, send the selector to main pages available at startup, and exit after confirmation. |
| `selector.mjs` | Match eligible pages and provide the orbit, CSS, model list, and controls. |
| `artwork.mjs` | Bundle the thumbnail strip, the five family portraits, and the transparent star field as WebP images for offline use. |
| `globe-spin.mjs`, [`surfaces/`](./surfaces/README.md) | Render the rotating surfaces on hover. The launcher sends the surface maps with the selector. The renderer releases textures when the panel closes. |
| `prices.json` | Editable reference prices read at launch. |

## From launch to the panel

1. **Start the app.** The launcher reads the price file, obtains a free local port, and starts Codex with the debugger bound to loopback. It requests the local target list only during startup. See the [Electron command-line switches](https://www.electronjs.org/docs/latest/api/command-line-switches).
2. **Find the chat windows.** The launcher connects through Chrome DevTools Protocol over WebSocket. When available in Node.js 22.4 or later, it uses the built-in client. Otherwise it loads the [bundled ws client](./vendor/ws/README.md). The launcher sends the selector, prices, and artwork to eligible top-level pages in the instance it started. The page waits for DOM readiness and confirms the installed version before the launcher disconnects. Eligible addresses are `app://-/index.html` and the specific desktop switch or recovery variants listed in the code.
3. **Find the active chat's model button.** `installModelSelector` locates the native model button next to the composer. `nativeProps` walks up the button's React Fiber tree to find the component with a model list and a selection callback. This depends on Codex internals. If the required data is unavailable, the native button continues to work.
4. **Render on demand.** The button initially uses thumbnail artwork. The full-size WebP images arrive with the page script, and the selector applies them when the panel first opens. Later opens reuse them. SVG draws the orbit and model connectors. CSS controls the family colors, highlights, and light and dark themes.
5. **React to window changes.** Composer replacement, chat switches, and model button attribute changes trigger incremental refreshes. Listeners live for the current document. Reloading the page or opening a separate window requires another injection. Panel resizing and model list scrolling queue connector layout once per animation frame, with at most eight visible model connectors.

## Catalog and selection

**The model catalog** comes from `modelOptions` or `models` on the native control. The selector preserves disabled and hidden states, including the native exception for a currently selected model. It classifies models from the ID and display name and places unmatched models in Other. It compares numeric version components, avoiding dates and model sizes. Ties retain catalog order.

**Model switching** checks whether the option is disabled and runs the native preselection callback before calling `onSelectModel`. A family switch selects its highest available version. The current reasoning effort carries over if the new model supports it. Otherwise the model's default applies. Codex controls availability and account permissions.

**Speed switching** uses `onSelectServiceTier`. A model change passes the model and reasoning effort, and the displayed speed follows the client's `selectedServiceTier`. A speed clicked during a model switch waits in page memory until the target model is active. The selector submits it only if the native control offers it. A chat switch cancels pending choices.

**Closing the panel** removes its window-level Escape listener, stops the size observer, and restores the model button's expanded state. Escape and the close button return focus to the model button. All shortcuts are scoped to the page.

## Interface language

The selector reads the effective language Codex writes to the document root, which incorporates manual selection and automatic detection. All Chinese locales use Simplified Chinese. Other locales use English. If the document has no language, the selector uses the browser's preferred language. Watching the root `lang` attribute and the `languagechange` event lets the selector refresh labels, price descriptions, and accessible names while the panel is open.

## Prices and context windows

`launch.mjs` reads `prices.json` beside the launcher and validates unique model names and three non-negative unit prices. The panel uses a case-insensitive model ID match followed by the optional `*` default. The file supplies display prices for models in the native catalog.

The selector prefers the live model's `contextWindow`. When absent, it uses `context_window` from `CODEX_HOME/models_cache.json`, read at launch. If `CODEX_HOME` is unset, the launcher uses `.codex` in the user's home directory. Unknown context sizes are omitted. This catalog file is the only Codex data file the selector reads.

## Troubleshooting a client update

| Symptom | Check first |
| --- | --- |
| The launcher cannot find the app or connect to the local debugger | `findApp` and `injectOnce` in `launch.mjs`, and whether the client supports launching with debugging enabled. |
| The debugger connects but reports no compatible main page | `isChatPage` in `selector.mjs`. Verify the local main page address and keep the match specific. |
| Clicking the model button still opens the native menu | The button selector in `installModelSelector` and the component fields read by `nativeProps`. |
| The panel opens but a model or speed change does not apply | `models`, `speeds`, `select`, and the native callback signatures. Check disabled choices and chat isolation first. |
| A new family appears in Other | Update family recognition, artwork, and orbit layout while retaining support for unknown models. |

Increment `VERSION` in `selector.mjs` after changing the page script. Quit the desktop app and run the launcher again. Use test models to verify Escape, manual speed changes, and chat switching without sending model requests.
