# Microsoft Store

Wincy is published in the Microsoft Store as **Wincy Clipboard**. The Store package is an **unsigned MSIX**: Partner Center signs it when you upload it, so no certificate is needed here.

| Partner Center field | value |
|---|---|
| Package/Identity/Name | `devnielo.WincyClipboard` |
| Package/Identity/Publisher | `CN=217EA17B-43B9-4F4E-BDA0-F142229CF27F` |
| Package/Properties/PublisherDisplayName | `devnielo` |
| Reserved name (manifest `DisplayName`) | `Wincy Clipboard` |
| Store ID | `9N0HTLPQMKCT` |

These values are in [`packaging/msix/AppxManifest.xml`](../packaging/msix/AppxManifest.xml). If Partner Center ever shows different ones (Product management → Product identity), change the manifest to match.

## Microsoft Intune

After the corrected package is published, Intune administrators can assign the Store listing to a pilot group of managed x64 Windows PCs.

1. In the Intune admin center, go to **Apps → All apps → Create → Microsoft Store app (new)**. Search for **Wincy Clipboard** and confirm the publisher **devnielo** and product ID **9N0HTLPQMKCT**.
2. Use the install context supported by the catalog entry for your enrollment type. The [Store catalog manifest](https://storeedgefd.dsx.mp.microsoft.com/v9.0/packageManifests/9N0HTLPQMKCT) lists user scope. Start with a Microsoft Entra joined pilot PC. Assign **Available for enrolled devices** to a user group for Company Portal installation, or **Required** for automatic installation. [Microsoft’s Intune deployment guide](https://learn.microsoft.com/en-us/intune/app-management/deployment/add-microsoft-store)
3. Ensure the Microsoft Edge WebView2 Evergreen Runtime is installed and permitted by your application control policy. The Store and runtime need their normal deployment and servicing connectivity. Wincy's clipboard interface loads from its executable and requires no local web server or inbound firewall rule. [Microsoft’s WebView2 enterprise guide](https://learn.microsoft.com/en-us/deployedge/webview2-enterprise)
4. In the pilot user's session, run `Get-AppxPackage devnielo.WincyClipboard | Select-Object Version, PackageFamilyName`. For this fix, expect version **0.3.1.0** or later and family **devnielo.WincyClipboard_8q73s18pta7yt**. Launch Wincy Clipboard from Start, copy a sample phrase in Notepad, press **Alt+V**, search for the phrase and paste it back. Repeat offline after installation. **Settings → Copy diagnostics** should identify the Store build.

If a corrected build still fails only on managed PCs, record the installed version, exact failing URL or error code, and any matching AppLocker or Code Integrity event for IT. Keep clipboard/DLP and application control policies in force during the pilot. [Microsoft’s WebView2 troubleshooting guide](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/measures)

## How the Store build differs

The same `wincy.exe` runs everywhere. When it starts inside the Store package (it has a package identity), it reports `Status.store = true` and:

- **never updates itself**: the Tauri updater is not loaded, there is no update check and Settings → Updates says "Updates come from the Microsoft Store." (Store policy). The Store build makes no network requests at all;
- **Launch at startup** uses the package's startup task `WincyStartup` instead of the `HKCU\...\Run` registry key, which MSIX virtualizes. If the user turned Wincy off in Windows Settings → Apps → Startup (or a policy did), Windows doesn't let the app turn itself back on: Wincy logs it and switches its own toggle off.

## Building the package

Every tagged release builds it. The **Release** workflow runs [`packaging/msix/build.ps1`](../packaging/msix/build.ps1) on the same `wincy.exe` as the installer (the SignPath-signed one when signing is on) and uploads `Wincy_X.Y.Z.0_x64.msix` as the workflow artifact **msix**. It is **not** attached to the GitHub release: an unsigned MSIX can't be installed by users.

To download it: Actions → the Release run for the tag → Artifacts → **msix**, or

```bash
gh run download <run-id> -n msix
```

To build it locally (Windows, PowerShell):

```powershell
./packaging/msix/build.ps1 -Version X.Y.Z         # -> src-tauri/target/msix/Wincy_X.Y.Z.0_x64.msix
```

`build.ps1` runs `pnpm tauri build --no-bundle` to compile the app with its production frontend embedded. To package an existing production build, pass `-Exe path/to/wincy.exe`. The script checks the executable for the frontend before packaging it. A plain `cargo build --release` can still target the Vite development server.

`-Version` accepts `X.Y.Z` or `vX.Y.Z`. `-OutDir` defaults to `src-tauri/target/msix`. The script stages `wincy.exe` and the logos from `src-tauri/icons`, writes the version as `X.Y.Z.0` (the Store requires the fourth part to be `0`), builds `resources.pri` (en-US default, es-ES) with `makepri` and packs with `makeappx`. It uses the newest Windows SDK in `C:\Program Files (x86)\Windows Kits\10\bin`, or, without one, downloads the `Microsoft.Windows.SDK.BuildTools` NuGet package into `%TEMP%\wincy-sdk-buildtools`.

### Trying the Store build before uploading

An unsigned package can't be installed, but with **Developer Mode** on (Settings → System → For developers) you can register the staged folder:

```powershell
# Quit the installed Wincy first: both would fight over Alt+V and the clipboard.
Add-AppxPackage -Register src-tauri/target/msix/stage/AppxManifest.xml
# ...test, then:
Get-AppxPackage devnielo.WincyClipboard | Remove-AppxPackage
```

Check: Settings → Updates shows the Store line, **Launch at startup** adds "Wincy" to Windows Settings → Apps → Startup, **Copy diagnostics** says `(Store)`, and **Open data folder** / **Open log folder** show your data (MSIX redirects AppData writes into the package's own folder).

## Submitting a version

The Store accepts each package version only once, and every update needs a higher one, so each submission is a new tagged release.

### Automatic submission from GitHub Actions

The **Release** workflow can send its verified MSIX to Partner Center for certification when you push a version tag. For example, tag the commit containing the 0.3.1 fix and this workflow as `v0.3.1`. The Store submission starts after packaging, even while the GitHub release is still a draft.

Configure this once for the published **Wincy Clipboard** listing:

1. In Partner Center, associate your Microsoft Entra tenant under **Account settings**. In **User management → Microsoft Entra applications**, add the application used by GitHub Actions and assign the **Manager** role required by the submission API. Copy its tenant and client IDs. Find the seller ID under **Account settings → Organization profile → Identifiers**. [Microsoft's GitHub Actions setup](https://learn.microsoft.com/en-us/windows/apps/publish/msstore-dev-cli/github-actions)
2. In the Entra app registration, create a client secret. In the repository's **Settings → Secrets and variables → Actions**, save its **value** as the repository secret `PARTNER_CENTER_CLIENT_SECRET`. Rotate it before expiry.
3. Under **Variables**, add `PARTNER_CENTER_SELLER_ID` and `PARTNER_CENTER_CLIENT_ID`. Add `PARTNER_CENTER_TENANT_ID` last to enable submission for future release runs. Without that variable the workflow still produces the MSIX for manual upload.
4. Choose automatic publication after certification in the Store submission settings if you want the update to reach users without a manual release. Store-installed copies receive published updates according to the device's Store update policy.

Check **Actions → Release → submit-store** for the upload result and **Partner Center → Wincy Clipboard** for certification and availability. If an existing submission is open, the job stops before uploading. Review that submission in Partner Center. If it already contains this version, track its certification there. Otherwise, when the listing is ready, use **Re-run failed jobs** on the same release run to submit the retained MSIX.

### Manual submission

1. Cut the release as in [RELEASING.md](RELEASING.md) and download the **msix** artifact.
2. [Partner Center](https://partner.microsoft.com/dashboard) → Apps and games → **Wincy Clipboard** → **Start update** (the first time: **Start your submission**).
3. **Packages**: remove the previous package, upload `Wincy_X.Y.Z.0_x64.msix`, keep only **Windows 10/11 Desktop** as device family.
4. **Store listings**: check English (United States) and Spanish (Spain) below; add "What's new in this version" from the listing text below (rewrite it from `CHANGELOG.md` for each version).
5. First submission only:
   - **Pricing and availability**: Free, all markets.
   - **Properties**: category, privacy policy URL, support contact (below).
   - **Age ratings**: the questionnaire below.
   - **Submission options → Notes for certification**: the `runFullTrust` justification below.
6. **Submit to the Store**. Certification usually takes a few days.

## Listing text

### English (en-us)

**Product name:** Wincy Clipboard

**Short description** (shown on top):

> Keyboard-first clipboard history for Windows. Press Alt+V, type, hit Enter. Fast, private, open source.

**Description:**

> Wincy keeps everything you copy and gets it back in a second. Press Alt+V and a command palette opens right next to your mouse cursor. Type a few letters to find any clip, press Enter and it is pasted straight into the app you were using.
>
> Wincy remembers text, rich text, images, file lists, links, colors and code, and labels each one automatically. It even reads the text in screenshots with the OCR built into Windows, so searching finds images too.
>
> Your history never leaves your PC: no account, no cloud, no telemetry. Wincy skips password managers, content that apps mark as private and text that looks like a secret, such as private keys, API tokens and card numbers.
>
> Wincy is free and open source (MIT): https://github.com/devnielo/wincy

**Features** (one per line):

```
Command palette next to your mouse cursor (Alt+V)
Text, rich text, images, files, links, colors and code
Fuzzy search, kind filters, app: and in: filters
Finds text inside images with Windows OCR
Enter pastes into the previous app; Shift+Enter as plain text
Quick actions: change case, format JSON, Base64 and URL encode
Snippets with variables like {date} and {clipboard}
Pins, named collections and global shortcuts for pins and snippets
Select several clips to paste, pin, delete or move them together
Date groups and the icon of the app each clip came from
Export and import your history
Private: local only, skips password managers and secrets
Light, dark or system theme, accent colors and a Glass style
English and Spanish
```

**What's new in this version** (0.4.0):

```
Wincy 0.4 makes the history easier to scan and to organize.

- Glass style: a see-through window that blurs the desktop behind it, with three transparency levels (Settings → Appearance). Classic stays the default.
- Collections: group your pinned clips under names such as "Work". Ctrl+K → Move to collection, and type in:work to see only that one.
- Multi-select: Ctrl+Click, Shift+Click, Shift+Up/Down or Ctrl+A, then paste the clips as one text, pin, delete or move them together.
- Date groups: Pinned, Today, Yesterday, This week and Older.
- App icons: each clip shows the icon of the app it was copied from.
- Richer preview: colored code, images at fit or 100% (Ctrl+0) with dimensions and file size, clearer links and file lists.
- A three-step welcome on first run, and empty states that tell you what to do next.
- Smoother, short animations that respect the Windows animation setting.

Everything still stays on your PC.
```

**Keywords** (up to 7):

```
clipboard, clipboard manager, clipboard history, copy paste, snippets, productivity, keyboard
```

### Spanish (es-es)

**Nombre del producto:** Wincy Clipboard

**Descripción breve:**

> Historial del portapapeles para Windows, pensado para el teclado. Pulsa Alt+V, escribe y pulsa Intro. Rápido, privado y de código abierto.

**Descripción:**

> Wincy guarda todo lo que copias y te lo devuelve en un segundo. Pulsa Alt+V y se abre una paleta de comandos junto al cursor del ratón. Escribe unas letras para encontrar cualquier elemento, pulsa Intro y se pega directamente en la aplicación que estabas usando.
>
> Wincy recuerda texto, texto enriquecido, imágenes, listas de archivos, enlaces, colores y código, y los etiqueta automáticamente. Además lee el texto de las capturas de pantalla con el OCR integrado en Windows, así que al buscar también encuentras imágenes.
>
> Tu historial nunca sale de tu PC: sin cuenta, sin nube, sin telemetría. Wincy ignora los gestores de contraseñas, el contenido que las aplicaciones marcan como privado y el texto que parece un secreto, como claves privadas, tokens de API y números de tarjeta.
>
> Wincy es gratuito y de código abierto (MIT): https://github.com/devnielo/wincy

**Características:**

```
Paleta de comandos junto al cursor del ratón (Alt+V)
Texto, texto enriquecido, imágenes, archivos, enlaces, colores y código
Búsqueda difusa, filtros por tipo y filtros app: e in:
Encuentra texto dentro de imágenes con el OCR de Windows
Intro pega en la aplicación anterior; Mayús+Intro como texto sin formato
Acciones rápidas: mayúsculas, formatear JSON, Base64 y URL
Plantillas con variables como {date} y {clipboard}
Fijados, colecciones con nombre y atajos globales para fijados y plantillas
Selecciona varios elementos para pegarlos, fijarlos, eliminarlos o moverlos juntos
Grupos por fecha y el icono de la aplicación de origen de cada elemento
Exporta e importa tu historial
Privado: solo local, ignora gestores de contraseñas y secretos
Tema claro, oscuro o del sistema, colores de acento y estilo Cristal
Inglés y español
```

**Novedades de esta versión** (0.4.0):

```
Wincy 0.4 hace el historial más fácil de recorrer y de organizar.

- Estilo Cristal: una ventana translúcida que desenfoca el escritorio, con tres niveles de transparencia (Ajustes → Apariencia). El estilo Clásico sigue siendo el predeterminado.
- Colecciones: agrupa tus elementos fijados con nombres como «Trabajo». Ctrl+K → Mover a una colección, y escribe in:trabajo para ver solo esa.
- Selección múltiple: Ctrl+Clic, Mayús+Clic, Mayús+Arriba/Abajo o Ctrl+A, y después pega los elementos como un solo texto, fíjalos, elimínalos o muévelos juntos.
- Grupos por fecha: Fijados, Hoy, Ayer, Esta semana y Anteriores.
- Iconos de aplicación: cada elemento muestra el icono de la aplicación desde la que se copió.
- Vista previa más completa: código coloreado, imágenes ajustadas o al 100 % (Ctrl+0) con dimensiones y tamaño de archivo, enlaces y listas de archivos más claros.
- Una bienvenida en tres pasos en el primer inicio y pantallas vacías que indican qué hacer.
- Animaciones breves y más suaves, que respetan el ajuste de animaciones de Windows.

Todo sigue quedándose en tu PC.
```

**Palabras clave:**

```
portapapeles, gestor de portapapeles, historial del portapapeles, copiar pegar, plantillas, productividad, teclado
```

### Screenshots

Desktop screenshots must be at least 1366 × 768. Use, in this order:

1. `docs/screenshots/palette-code.png` (1542 × 772)
2. `docs/screenshots/palette-ocr.png` (1542 × 772)
3. `docs/screenshots/palette-color.png` (1542 × 772)

`docs/screenshots/settings-appearance.png` (832 × 657) is too small: place it on a 1366 × 768 background or take a new one first. The same images work for both languages; Spanish screenshots are optional.

## Properties

| field | value |
|---|---|
| Category | **Productivity** (alternative: Utilities & tools) |
| Privacy policy URL | `https://github.com/devnielo/wincy#privacy` |
| Website | `https://devnielo.github.io/wincy/` |
| Support contact | `https://github.com/devnielo/wincy/issues` |
| System requirements | Keyboard recommended; mouse optional |

## Age rating (IARC questionnaire)

Category: **app** (not a game, not a browser). Answer **No** to every question:

- No violence, sexual content, crude humor, drugs, alcohol, tobacco or gambling.
- No user-generated content shared with other users, no chat or interaction between users.
- No sharing of the user's location or personal information with anyone.
- No digital purchases, ads or in-app purchases.
- No unrestricted internet access (links only open in the user's own browser when they choose to).

Expected rating: 3+ / Everyone.

## Restricted capability: `runFullTrust`

Paste into **Submission options → Notes for certification** (and the capability's justification field when asked):

> Wincy is a clipboard manager (desktop app packaged with the Desktop Bridge) and needs runFullTrust for Win32 APIs that have no AppContainer equivalent:
> 1. Clipboard listener: AddClipboardFormatListener / WM_CLIPBOARDUPDATE to record clipboard history in the background, including when the app has no focus.
> 2. Global hotkey: RegisterHotKey (Alt+V by default, plus user-defined shortcuts for pinned clips and snippets) to open the palette from any app.
> 3. Pasting into the previous window: it restores the window that was in the foreground and sends Ctrl+V with SendInput, so the chosen clip is pasted where the user was typing.
> 4. Notification area (tray) icon and menu to show the history, pause capture and quit, while running in the background.
> All data stays on the device (local SQLite database); the app sends nothing over the network.
>
> To test: run the app, copy some text in any app, press Alt+V, pick an entry and press Enter: it is pasted into the previous app.
