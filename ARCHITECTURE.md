# Galaxy Model Selector architecture

English | [简体中文](./ARCHITECTURE.zh-CN.md)

Node.js launches the desktop client, reads local configuration, and sends a page script. The selector runs inside the Codex chat page and uses the active chat's native controls for the model catalog, available options, and selection callbacks.

| File | Role |
| --- | --- |
| `launch-macos.command`, `launch-windows.cmd` | Change to the script directory and forward view arguments to Node. |
| `launch.mjs` | Locate the desktop app, validate prices, send the selector to main pages available at startup, and exit after confirmation. |
| `selector.mjs` | Check the page URL, bundle both views, and manage its lifetime in the document. |
| `ui/mode.mjs` | Read the committed product mode and observe changes to the mode or active page. |
| `ui/picker.mjs`, `ui/stage.mjs` | Share the native control, model and effort selection, gestures, placement, and focus restoration across both views. |
| `ui/orbit.mjs`, `globe-spin.mjs` | Draw 2D paths and model connectors and rotate the artwork on hover. |
| `ui/scene.mjs`, `ui/galaxy.mjs` | Lay out the 3D view, follow the chat theme, and render with WebGL 2 or static artwork. |
| `artwork.mjs` | Bundle the thumbnail strip, the five family portraits, and the transparent star field as WebP images for offline use. |
| [`surfaces/`](./surfaces/README.md) | Supply global maps for 2D and materials with city lights or elevation data for 3D. |
| `prices.json` | Editable reference prices read at launch. |

## From launch to the panel

1. **Start the app.** The launcher validates any optional initial view, reads prices and both pairs of compressed surface maps, obtains a free local port, and starts Codex with the debugger bound to loopback. It requests the local target list only during startup. See the [Electron command-line switches](https://www.electronjs.org/docs/latest/api/command-line-switches).
2. **Find the chat windows.** The launcher connects through Chrome DevTools Protocol over WebSocket. When available in Node.js 22.4 or later, it uses the built-in client. Otherwise it loads the [bundled ws client](./vendor/ws/README.md). The launcher sends the selector, prices, and artwork to eligible top-level pages in the instance it started. The page waits for DOM readiness and confirms the installed version before the launcher disconnects. Eligible addresses are `app://-/index.html` and the specific desktop switch or recovery variants listed in the code.
3. **Find the active chat's model button.** `watchCodexMode` reads the sidebar product switcher and excludes Chat and Work. While the mode is unknown, only mode detection runs. Leaving Codex removes the picker, cancels pending actions, and releases rendering resources. Returning to Codex reuses the resources already delivered to the document. `installModelSelector` locates the native model button next to the composer. `nativeProps` walks up the button's React Fiber tree to find the component with a model list and a selection callback. This depends on Codex internals. If the required data is unavailable, the native button continues to work.
4. **Render on demand.** Both renderers ship in one script. Only the thumbnail strip is displayed before the panel opens. Each stage is created on first use, with only the active stage and its CSS mounted. The 2D view draws SVG paths and decodes globe maps on hover. The 3D view places a transparent canvas over the active chat color. It generates the galaxy procedurally and decodes textures as the Sun, Earth, or Moon becomes visible. If WebGL 2 is unavailable or the context is lost, static artwork takes its place. Both views keep the controls in HTML.
5. **React to window changes.** Composer replacement, chat switches, and model button attribute changes trigger incremental refreshes. The 2D view batches connector layout once per frame for up to eight visible rows. The 3D view follows `requestAnimationFrame` at the cadence supplied by the system, with elapsed time controlling motion. Drawing stops when the window is hidden or the animation settles. A page reload destroys document state. A new window needs its own installation.

## Switching views

The 2D and 3D buttons switch stages inside the same dialog. Both stages share the model list, controls and pending selection. Switching cancels outstanding animation frames, disconnects the previous layout observers and releases its textures. The picker keeps compiled shaders for reuse. Switching views never calls a native model or tier callback.

A fresh profile starts in 2D. The picker saves a manual change in `localStorage` under `galaxyModelSelector.view`. The optional launch argument overrides the initial view for that launch. A same-version injection refreshes metadata without resetting the current view. If storage is unavailable, changes still work in the current document.

## Catalog and selection

**The model catalog** comes from `modelOptions` or `models` on the native control. The selector preserves disabled and hidden states, including the native exception for a currently selected model. It classifies models from the ID and display name and places unmatched models in Other. It compares numeric version components, avoiding dates and model sizes. Ties retain catalog order.

**Model switching** checks whether the option is disabled and runs the native preselection callback before calling `onSelectModel`. A family switch selects its highest available version. The current reasoning effort carries over if the new model supports it. For a missing effort level, the picker chooses the closest supported one and prefers the lower level on a tie. It uses a valid model default only when ranking cannot resolve the choice. The original preference stays local to the current chat until a manual effort change or a chat switch.

**Ultra and Full access** apply only to a user action in the active picker when the current composer already uses Full access. The native model selection callback checks model restrictions first. During that one synchronous call, the picker recognizes the specific combination prompt, leaves the modal queue unchanged, restores the native interface, and invokes the native keep-access and close callbacks. Other prompts, asynchronous requests, and unrecognized flows follow the normal client behavior. The picker never enables Full access or keeps a listener waiting to click a dialog.

**Speed switching** uses `onSelectServiceTier`. A model change passes the model and reasoning effort, and the displayed speed follows the client's `selectedServiceTier`. A speed clicked during a model switch waits in page memory until the target model is active. The selector submits it only if the native control offers it. A chat switch cancels pending choices.

**Closing the panel** removes its window-level Escape listener, stops the size observer, and restores the model button's expanded state. Escape and the close button return focus to the model button. If another native dialog opens, it retains focus and Escape handling. All shortcuts are scoped to the page.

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
| Clicking the model button still opens the native menu | Product detection in `ui/mode.mjs`, then the button selector and the fields read by `nativeProps` in `ui/picker.mjs`. |
| The panel opens but a model or speed change does not apply | `models`, `speeds`, `select`, and the native callback signatures. Check disabled choices and chat isolation first. |
| A new family appears in Other | Update family recognition, artwork, and orbit layout while retaining support for unknown models. |

Run `node --test` from the project root to check page isolation, the 2D default, legacy launch arguments, and reuse of an existing picker. These checks use an isolated Node context and do not start Codex.

Increment `VERSION` in `selector.mjs` after changing the page script. Quit the desktop app and run the launcher again. Use test models to verify Escape, manual speed changes, and chat switching without sending model requests.
