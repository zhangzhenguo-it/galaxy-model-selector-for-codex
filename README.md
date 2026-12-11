# Galaxy Model Selector

English | [简体中文](./README.zh-CN.md)

Turn the Codex desktop model button into an interactive orbit. Select the Sun, galaxy, Earth, or Moon to switch to the Sol, Astra, Terra, or Luna family. The panel shows model names, reference prices, and context windows in light and dark themes.

The selector follows the Codex interface language. Selecting Chinese manually or detecting it automatically shows Simplified Chinese. All other languages use English. Changes apply while the panel is open.

**Tested on macOS. The Windows launcher still needs testing on Windows.** Sign in with your usual Codex account.

## Screenshots

Both screenshots show GPT-6.2-Sol with Ultrafast speed and XHigh reasoning effort.

**Light theme**

![Sol in the light theme with reference prices and context windows for three models](./docs/images/galaxy-selector-light-en.png)

**Dark theme**

![Sol in the dark theme with orange paths linking the Sun to the model list](./docs/images/galaxy-selector-dark-en.png)

## Quick start

Install the Codex desktop app and [Node.js](https://nodejs.org/) **20.0.0 or later**. For a new Node installation, choose a supported LTS release. Keep the downloaded directory structure intact, including `vendor/`. The launchers run directly with Node.js.

| Platform | Launch |
| --- | --- |
| macOS | Save your work, quit Codex with `⌘Q`, and double-click **launch-macos.command**. |
| Windows | Save your work, fully exit Codex, including from the system tray if present, and double-click **launch-windows.cmd**. |

When you see `Installation complete`, the launcher exits and you can close the terminal. Open a chat and click the model button next to the composer. The high-resolution artwork is available on the first open even after the launcher exits.

The selector stays available as you switch chats in the same window. For a new window or after a full page reload, save your work, quit Codex completely, and run the launcher again.

You can also run this command from a terminal in the project directory on either platform.

```sh
node launch.mjs
```

## Using the selector

- **Hover over a celestial body.** The Sun, Earth, and Moon enlarge and rotate. Astra enlarges by 16% as its spiral arms turn in the plane of the inclined disk. Moving the pointer away pauses the rotation. Hover again to resume from the same angle. With Reduce Motion enabled, hovering only enlarges the artwork.
- **Switch families.** Click a celestial body, drag the orbit sideways, or focus a family button and use the arrow keys. Switching selects the highest available version in the new family. Click a specific model to choose it. Reopening the panel retains your selection.
- **Adjust speed and reasoning effort.** The model button next to the composer shows the active reasoning level in the same color as the native Codex control. Open the orbit to change speed or reasoning effort. When you switch models, speed follows the Codex setting.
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
