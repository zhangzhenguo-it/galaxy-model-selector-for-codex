# Galaxy Model Selector

English | [简体中文](./README.zh-CN.md)

Turn the Codex desktop model button into an interactive orbit. Select the Sun, galaxy, Earth, or Moon to switch to the Sol, Astra, Terra, or Luna family. The panel shows model names, reference prices, and context windows in light and dark themes.

The selector follows the Codex interface language. Selecting Chinese manually or detecting it automatically shows Simplified Chinese. All other languages use English. Changes apply while the panel is open.

**Tested on macOS. The Windows launcher still needs testing on Windows.** Sign in with your usual Codex account.

## Quick start

Install the Codex desktop app and [Node.js](https://nodejs.org/) **20.0.0 or later**. For a new Node installation, choose a supported LTS release. Keep the downloaded directory structure intact, including `ui/`, `surfaces/` and `vendor/`. The launchers run directly with Node.js.

| Platform | Launch |
| --- | --- |
| macOS | Save your work, quit Codex with `⌘Q`, and double-click **launch-macos.command**. |
| Windows | Save your work, fully exit Codex, including from the system tray if present, and double-click **launch-windows.cmd**. |

When you see `Installation complete`, the launcher exits and you can close the terminal. Open a chat and click the model button next to the composer. The high-resolution artwork is available on the first open even after the launcher exits.

The selector stays available as you switch chats in the same window. For a new window or after a full page reload, save your work, quit Codex completely, and run the launcher again.

## Choose a view

**Double-click a launcher or omit the argument for 2D.** To start in 3D, quit Codex completely and run the command for your platform from the project directory. The argument is case-insensitive and applies to one launch.

| Entry point | 2D orbit (default) | 3D galaxy |
| --- | --- | --- |
| macOS | `./launch-macos.command` | `./launch-macos.command 3d` |
| Windows PowerShell | `.\launch-windows.cmd` | `.\launch-windows.cmd 3d` |
| Node.js | `node launch.mjs` | `node launch.mjs 3d` |

All three accept `--type 2d`, `--type 3d` and `--type=3d`. Run `node launch.mjs --help` for usage. Invalid arguments stop the launcher before it starts the app.

The selector waits for the window to enter Codex mode. Switching to Chat or Work restores the native controls. Returning to Codex brings back the selected view.

## Screenshots

The screenshots use a sample catalog. Codex determines the models and settings available to your account.

| View | Light | Dark |
| --- | --- | --- |
| 2D orbit | ![Sol in the light theme](./docs/images/galaxy-selector-light-en.png) | ![Sol in the dark theme](./docs/images/galaxy-selector-dark-en.png) |
| 3D galaxy | ![Astra with a light background](./docs/images/galaxy-3d-light-en.png) | ![Terra with city lights on its night side](./docs/images/galaxy-3d-dark-en.png) |

## Using the selector

- **Hover in 2D.** The Sun, Earth, and Moon enlarge and rotate. Astra enlarges by 16% as its spiral arms turn in the plane of the inclined disk. Moving the pointer away pauses the rotation. Hover again to resume from the same angle. With Reduce Motion enabled, hovering only enlarges the artwork.
- **Explore in 3D.** Move the pointer or drag horizontally to shift the view. The sky fades into the active chat background. Rendering stops when the scene settles and respects Reduce Motion. If WebGL 2 is unavailable, a static image keeps all controls usable.
- **Switch families.** Click a celestial body, drag the orbit sideways, or focus a family button and use the arrow keys. Switching selects the highest available version in the new family. Click a specific model to choose it. Reopening the panel retains your selection.
- **Adjust speed and reasoning effort.** The model button next to the composer shows the active reasoning level in the same color as the native Codex control. Open the orbit to change speed or reasoning effort. When you switch models, speed follows the Codex setting. If the target model lacks the current effort level, the picker uses the closest available one. Switching back in the same chat restores your previous choice until you explicitly pick a different effort.
- **Ultra and Full access.** When the chat already uses Full access, selecting Ultra in this picker keeps that permission without the combination prompt. The picker never enables Full access. Native controls, unrelated prompts, and unrecognized confirmation flows retain their normal behavior.
- **Inspect model information.** Each row shows reference prices for input, cached input, and output, plus the context window when known. The Other family appears when the client has a visible model outside the named families.
- **Close or disable the selector.** Press `Esc` to close the panel and return focus to the model button. To restore the native selector, fully quit Codex and reopen it from its app icon.

## Reference prices

Edit [prices.json](./prices.json), save it, quit Codex, and run the launcher again. Prices are editable references in **USD per million tokens**. Your provider controls actual billing and subscription limits.

Keep the file as a valid JSON array.

```json
[
  {
    "modelName": "example-model",
    "inputPerMillion": 2,
    "cachedInputPerMillion": 0.1,
    "outputPerMillion": 10
  }
]
```

Model IDs are matched without regard to case. The optional `"*"` entry supplies a price labeled Default. Remove it to show prices only for explicitly configured models. Unmatched models then show No pricing configured. Each unit price must be a non-negative number.

## Finding the desktop app

On macOS, the launcher searches the system and user Applications folders and checks the bundle identifier. If your installation is elsewhere, run this command in the project directory with the actual app bundle path.

```sh
CODEX_APP_PATH="/path/to/Codex.app" node launch.mjs
```

On Windows, the launcher checks the current user's app package manifest and common install locations. If the launcher cannot locate the app, open PowerShell in the project directory and provide the path to the desktop executable.

```powershell
$env:CODEX_APP_PATH = 'D:\Apps\Codex\Codex.exe'
node .\launch.mjs
```

- **Node is missing.** Check with `node --version`. Reopen the terminal after installing or upgrading Node. The macOS launcher looks for Node on the current `PATH` and in common install locations. If Node is only available inside your terminal, use `node launch.mjs` there.
- **macOS cannot execute the launcher.** Run `chmod +x ./launch-macos.command` in the project directory or use the Node command above.
- **Codex opens without an orbit.** Confirm that the launcher printed `Installation complete` and open a chat with a native model button. Client updates may change the page address, selectors, or model fields.
- **A client version needs an adaptation.** Share your operating system, Codex and Node versions, the terminal error, and the relevant section of the [architecture guide](./ARCHITECTURE.md). Keep account details, tokens, and chat transcripts private.

## Local debugging and test coverage

The launcher opens a temporary debug port bound to `127.0.0.1` for this Codex instance. The port can control the desktop page. Keep it private and on loopback. The launcher exits after installation, and Codex holds the port until the app quits.

On Apple Silicon macOS, the launcher has been tested with the desktop client through startup, installation, and automatic launcher exit. In an isolated profile, test models covered catalog filtering, family switching, reference prices, context windows, speed, reasoning effort, high-resolution artwork, and Esc without sending model requests. Windows installation paths and launch flags may vary by client version.

## Community

- [LINUX DO](https://linux.do)

## License

This independent third-party tool for Codex desktop is available under the [MIT License](./LICENSE).
