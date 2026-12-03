<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Logo de Wincy">
</p>

<h1 align="center">Wincy</h1>

<p align="center">
  <b>El gestor de portapapeles para Windows que se usa con el teclado.</b><br>
  Pulsa <kbd>Alt</kbd>+<kbd>V</kbd>, escribe y pulsa <kbd>Enter</kbd>. Rápido, privado y de código abierto.
</p>

<p align="center">
  <a href="https://github.com/devnielo/wincy/releases/latest"><img src="https://img.shields.io/github/v/release/devnielo/wincy?sort=semver" alt="Última versión"></a>
  <a href="https://github.com/devnielo/wincy/actions/workflows/ci.yml"><img src="https://github.com/devnielo/wincy/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/devnielo/wincy" alt="Licencia MIT"></a>
  <a href="https://buymeacoffee.com/devnielo"><img src="https://img.shields.io/badge/Inv%C3%ADtame%20a%20un%20caf%C3%A9-FFDD00?logo=buymeacoffee&logoColor=000" alt="Invítame a un café"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · Español
</p>

<p align="center"><img src="docs/screenshots/palette-code.png" width="720" alt="Paleta de Wincy con el panel de vista previa de código"></p>

## Características

- **Se abre donde estás:** la paleta de comandos aparece junto al cursor del ratón, no en una esquina de la pantalla.
- **Todo lo que copias:** texto, texto enriquecido (HTML), imágenes, listas de archivos, URL, colores y código, detectados y etiquetados automáticamente.
- **Búsqueda difusa** por contenido y aplicación de origen, con filtros rápidos por tipo (<kbd>Tab</kbd>), un filtro `app:` (`app:chrome`) y un filtro `in:` para colecciones (`in:trabajo`). En historiales muy grandes, un índice de texto completo encuentra también los elementos antiguos.
- **Busca dentro de las imágenes:** el texto de las capturas de pantalla y otras imágenes copiadas se lee con el OCR que trae Windows, en tu PC, así que la búsqueda también las encuentra.
- **Pega en cualquier sitio:** <kbd>Enter</kbd> pega directamente en la aplicación que estabas usando; <kbd>Shift</kbd>+<kbd>Enter</kbd> pega como texto sin formato.
- **Pegado rápido:** <kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>9</kbd> pega el elemento visible número N.
- **Acciones rápidas:** <kbd>Ctrl</kbd>+<kbd>K</kbd> sobre un elemento para cambiar mayúsculas y minúsculas, recortarlo, formatear JSON, codificar o decodificar Base64 y URL, abrir un enlace, mostrar un archivo en el Explorador o pegar un color como HEX, RGB o HSL.
- **Plantillas** para el texto que escribes una y otra vez, con variables como `{date}` y `{clipboard}` que se rellenan al pegar.
- **Fijados:** los elementos fijados se conservan siempre y nunca se recortan del historial.
- **Colecciones:** agrupa tus fijados con nombres como «Trabajo» o «Direcciones»; la lista muestra cada una bajo su propio encabezado.
- **Selección múltiple:** marca varios elementos con <kbd>Ctrl</kbd>+clic, <kbd>Shift</kbd>+clic, <kbd>Ctrl</kbd>+<kbd>Enter</kbd> o <kbd>Shift</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd> y pégalos como un solo texto, fíjalos, elimínalos o muévelos a una colección de una vez.
- **Una lista fácil de recorrer:** los elementos se agrupan en Fijados, Hoy, Ayer, Esta semana y Anteriores, y cada uno muestra el icono de la aplicación desde la que se copió.
- **Atajos globales** para elementos fijados y plantillas: pégalos en cualquier aplicación sin abrir la paleta.
- **Exportar / importar** el historial y las plantillas a un archivo, como copia de seguridad o para llevarlos a otro PC.
- **Panel de vista previa flotante** junto a la paleta (a la derecha o a la izquierda, donde quepa) que muestra completo el elemento seleccionado o bajo el ratón: textos largos, código coloreado, imágenes ajustadas o al 100 % con sus dimensiones y tamaño de archivo, enlaces, colores y listas de archivos, con scroll.
- **También con el ratón:** arrastra la paleta desde la barra de búsqueda; cada atajo tiene su botón: pegar, texto plano, fijar, eliminar, pausar la captura, vista previa y ajustes.
- **Privado por diseño:** todo en local; ignora los gestores de contraseñas, el contenido marcado como sensible y el texto que parece un secreto (claves privadas, tokens de API, números de tarjeta); puedes pausar la captura desde la bandeja y, si quieres, hacer que los elementos antiguos caduquen tras unos días.
- **Ligero:** captura por eventos (sin sondeo), efecto translúcido nativo de Windows (Mica / Acrylic) y un binario Tauri pequeño.
- **A tu gusto:** tema del sistema, claro u oscuro, un color de énfasis (el de Windows por defecto, u otro de siete) y dos estilos: Clásico o Cristal, translúcido y con transparencia ajustable.
- **Una bienvenida breve** en el primer inicio enseña el atajo, lo básico y qué se queda en privado; sáltala con <kbd>Esc</kbd>.
- **Actualizaciones automáticas firmadas** e interfaz en inglés y español, o una **versión portable** que lo guarda todo en su propia carpeta.

## Instalación

**Microsoft Store (recomendado):** [Wincy Clipboard](https://apps.microsoft.com/detail/9N0HTLPQMKCT). Se instala sin avisos de SmartScreen y la Tienda lo mantiene actualizado.

Para equipos Windows administrados, consulta la [guía de despliegue con Microsoft Intune](docs/STORE.md#microsoft-intune).

**O el instalador de GitHub:**

1. Descarga el instalador más reciente (`*_x64-setup.exe`) desde [Releases](https://github.com/devnielo/wincy/releases/latest).
2. Ejecútalo. Se instala solo para tu usuario; no necesita permisos de administrador.
3. Wincy se inicia en la bandeja del sistema. Pulsa <kbd>Alt</kbd>+<kbd>V</kbd>.

> **¿"Windows protegió su PC"?** El instalador todavía no está firmado con un certificado de firma de código de pago, así que SmartScreen puede mostrar un aviso. Haz clic en **Más información → Ejecutar de todas formas**. Si lo prefieres, [compílalo tú mismo](#compilar-desde-el-código-fuente).

La versión de GitHub busca actualizaciones al iniciarse (puedes desactivarlo en Ajustes). Las actualizaciones están firmadas y se verifican antes de instalarse.

Requiere Windows 10 u 11 (x64). WebView2 ya viene incluido en Windows 10/11.

### Versión portable

¿Prefieres no instalar nada? Descarga `Wincy_<versión>_x64-portable.zip` de la misma versión, extrae el zip completo en una carpeta en la que puedas escribir (vale una memoria USB) y ejecuta `wincy.exe`. No lo ejecutes desde dentro del zip.

Lo que la hace portable es el archivo vacío llamado `portable` junto a `wincy.exe`: el historial, las imágenes, los ajustes y los registros se guardan en una carpeta `data` junto al ejecutable en lugar de en tu perfil de usuario. La versión portable no se inicia con Windows (la opción no aparece) y no se actualiza sola: cuando hay una versión nueva te avisa y abre la página de descarga; sustituye `wincy.exe` y conserva la carpeta `data`. Como el instalador, el ejecutable todavía no está firmado, así que SmartScreen puede avisar la primera vez.

## Uso

Copia como siempre. Cuando necesites algo de nuevo, pulsa <kbd>Alt</kbd>+<kbd>V</kbd> (configurable), escribe unas letras y pulsa <kbd>Enter</kbd>.

### Atajos de teclado

| Teclas | Acción |
|---|---|
| <kbd>Alt</kbd>+<kbd>V</kbd> | Abrir la paleta (global, configurable) |
| *escribir* | Filtrar (búsqueda difusa) por contenido (también el texto de las imágenes), aplicación de origen o tipo; `app:nombre` deja solo lo copiado desde esa aplicación, `in:nombre` solo lo que está en esa colección |
| <kbd>↑</kbd> / <kbd>↓</kbd>, <kbd>RePág</kbd> / <kbd>AvPág</kbd>, <kbd>Inicio</kbd> / <kbd>Fin</kbd> (<kbd>Ctrl</kbd>+<kbd>Inicio</kbd> / <kbd>Fin</kbd>) | Mover la selección |
| <kbd>Enter</kbd> | Pegar (con varios elementos seleccionados: pegarlos como un solo texto sin formato, uno por línea) |
| <kbd>Shift</kbd>+<kbd>Enter</kbd> | Pegar como texto sin formato |
| <kbd>Alt</kbd>+<kbd>1</kbd> … <kbd>Alt</kbd>+<kbd>9</kbd> | Pegar el elemento visible número N (los fijados van primero, así que <kbd>Alt</kbd>+<kbd>1</kbd> es el primer fijado) |
| <kbd>Ctrl</kbd>+clic, <kbd>Shift</kbd>+clic | Seleccionar o quitar un elemento; seleccionar un rango |
| <kbd>Ctrl</kbd>+<kbd>Enter</kbd> | Seleccionar o quitar el elemento resaltado (el <kbd>Ctrl</kbd>+clic del teclado) |
| <kbd>Shift</kbd>+<kbd>↑</kbd> / <kbd>Shift</kbd>+<kbd>↓</kbd> | Ampliar la selección |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | Seleccionar todos los elementos visibles |
| <kbd>Ctrl</kbd>+<kbd>K</kbd> | Acciones rápidas del elemento seleccionado (escribe para filtrar, <kbd>Enter</kbd> ejecuta, <kbd>Esc</kbd> cierra); con varios elementos seleccionados, **Mover a una colección…** |
| <kbd>Ctrl</kbd>+<kbd>P</kbd> | Fijar / desfijar (toda la selección, si la hay) |
| <kbd>Ctrl</kbd>+<kbd>Supr</kbd> | Eliminar el elemento (con varios seleccionados pregunta antes; <kbd>Ctrl</kbd>+<kbd>Supr</kbd> otra vez lo confirma) |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | Cambiar el filtro de tipo: todo → texto → url → color → código → imagen → archivos → plantillas |
| <kbd>Ctrl</kbd>+<kbd>Espacio</kbd> | Mostrar / ocultar la vista previa |
| <kbd>Ctrl</kbd>+<kbd>0</kbd> | Cambiar la imagen de la vista previa entre ajustada y 100 % |
| <kbd>Ctrl</kbd>+<kbd>,</kbd> | Abrir los ajustes |
| <kbd>Esc</kbd> | Quitar la selección, después borrar la búsqueda y después salir de un filtro de tipo vacío (vuelve a Todo); si no hay nada de eso, cerrar la paleta (en ajustes: volver a la paleta) |
| *el tuyo* | Pegar un elemento fijado o una plantilla que tenga su propio atajo, desde cualquier aplicación (global) |

El menú del icono de la bandeja permite abrir la paleta o los ajustes, pausar la captura, borrar el historial (los fijados se conservan) o salir.

Si desactivas **Pegar en la aplicación activa** en Ajustes, Wincy solo copia el elemento al portapapeles y lo pegas tú.

Si otro programa ya usa tu atajo, Wincy no puede registrarlo: al arrancar abre los Ajustes con un aviso (y la descripción del icono de la bandeja indica que el atajo no está disponible) para que grabes otro.

### Búsqueda

Escribe unas letras de cualquier cosa del elemento: su texto, el texto que Wincy encontró en una imagen, la aplicación de origen o el tipo. Añade `app:<nombre>` para quedarte solo con lo copiado desde aplicaciones cuyo nombre contiene `<nombre>` (sin distinguir mayúsculas y sin `.exe`); repítelo para admitir varias aplicaciones. `in:<nombre>` funciona igual con las [colecciones](#colecciones): deja solo los elementos de una colección cuyo nombre contiene `<nombre>`.

| Búsqueda | Encuentra |
|---|---|
| `factura` | elementos que contienen algo parecido a "factura", también capturas de una |
| `app:code debounce` | "debounce" en lo copiado desde VS Code (`Code.exe`) |
| `app:chrome app:edge` | todo lo copiado desde Chrome o Edge |
| `in:trabajo` | los elementos de tu colección «Trabajo» |

El texto de las imágenes se reconoce en segundo plano con el motor OCR de Windows, en uno de tus idiomas de visualización de Windows; no se sube nada. Si no hay ningún idioma de OCR instalado, las imágenes se guardan igual, pero no se pueden buscar por su texto. Para desactivarlo, usa Ajustes → **Reconocer texto en imágenes**.

Con un historial grande, la paleta tiene a mano todos los fijados y los 2000 elementos más recientes para la búsqueda difusa instantánea. Si tienes más, la búsqueda también mira en los antiguos con un índice de texto completo (busca por el principio de las palabras y no distingue acentos) y muestra lo que encuentra después del resto de resultados.

### Acciones rápidas

Pulsa <kbd>Ctrl</kbd>+<kbd>K</kbd> (o haz clic en **Acciones** en la barra inferior) para ver qué puedes hacer con el elemento seleccionado. Escribe para filtrar la lista, <kbd>Enter</kbd> ejecuta una acción y <kbd>Esc</kbd> la cierra. Solo aparecen las acciones que tienen sentido para ese elemento:

| Elemento | Acciones |
|---|---|
| Texto | MAYÚSCULAS, minúsculas, Mayúscula En Cada Palabra, Quitar espacios de los extremos, Unificar espacios, Quitar saltos de línea; Formatear / Minificar JSON (si es JSON válido); codificar / decodificar Base64 y URL (decodificar solo si el resultado es texto legible); **Guardar como plantilla…** |
| Enlace | **Abrir en el navegador** (enlaces http, https y mailto) |
| Archivos | **Mostrar en el Explorador** (el primer archivo) |
| Color | Pegar como HEX, RGB o HSL |
| Cualquier elemento | **Mover a una colección…** |
| Elemento fijado | **Asignar atajo…** |

El texto transformado se pega sin formato. El elemento del historial no cambia y el texto transformado no se añade al historial.

### Seleccionar varios elementos

<kbd>Ctrl</kbd>+clic añade un elemento a la selección o lo quita (desde el teclado: ve hasta él con las flechas y pulsa <kbd>Ctrl</kbd>+<kbd>Enter</kbd>), <kbd>Shift</kbd>+clic selecciona un rango, <kbd>Shift</kbd>+<kbd>↑</kbd> / <kbd>Shift</kbd>+<kbd>↓</kbd> la amplía desde el teclado y <kbd>Ctrl</kbd>+<kbd>A</kbd> selecciona todos los elementos visibles. El pie muestra cuántos hay seleccionados.

- <kbd>Enter</kbd> los pega en el orden de la lista como un solo texto sin formato, un elemento por línea. Las imágenes y los archivos se omiten, y el pie indica cuántos.
- <kbd>Ctrl</kbd>+<kbd>P</kbd> los fija todos, o los desfija todos si ya estaban todos fijados.
- <kbd>Ctrl</kbd>+<kbd>Supr</kbd> los elimina tras una confirmación.
- <kbd>Ctrl</kbd>+<kbd>K</kbd> los mueve a una colección.
- <kbd>Esc</kbd> quita la selección.

Las plantillas no se pueden seleccionar así.

### Colecciones

Las colecciones son grupos con nombre para los elementos fijados, como «Trabajo» o «Direcciones». Pulsa <kbd>Ctrl</kbd>+<kbd>K</kbd> sobre un elemento, elige **Mover a una colección…** y escoge una, o **Nueva colección…** para crearla en el momento. Mover un elemento a una colección también lo fija; al desfijarlo sale de ella.

En la lista, los fijados sin colección van primero, en **Fijados**, y después cada colección bajo su nombre. Escribe `in:trabajo` para ver solo esa colección. Cambia el nombre, el orden o elimina colecciones en Ajustes → **Colecciones**; al eliminar una, sus elementos siguen fijados. La exportación y la importación incluyen las colecciones.

### Plantillas

Las plantillas son textos que pegas a menudo: una firma, una dirección, una respuesta tipo. Añádelas, edítalas y elimínalas en Ajustes → **Plantillas**, o convierte un elemento en plantilla con **Guardar como plantilla…** en sus acciones rápidas. En la paleta tienen su propio filtro (**Plantillas**, el último al pulsar <kbd>Tab</kbd>) y la búsqueda incluye su nombre y su texto; <kbd>Enter</kbd> pega la plantilla sin formato.

Estas variables se rellenan al pegar:

| Variable | Se convierte en |
|---|---|
| `{date}` | la fecha de hoy en el formato de fecha corta de Windows |
| `{time}` | la hora actual (`HH:MM`) |
| `{datetime}` | la fecha y la hora |
| `{clipboard}` | el texto que hay ahora en el portapapeles |
| `{{` | una `{` literal |

Cualquier otra `{palabra}` se pega tal cual.

### Atajos para fijados y plantillas

Da a un elemento fijado su propio atajo con **Asignar atajo…** en sus acciones rápidas, o a una plantilla en su editor. Al pulsar ese atajo en cualquier aplicación, el elemento o la plantilla se pega al momento, sin abrir la paleta. La fila de un elemento con atajo lo muestra como una pequeña tecla junto al icono de fijado.

Al desfijar o eliminar un elemento se quita su atajo. Wincy no acepta atajos que ya usa ni las mismas combinaciones que el atajo principal (como <kbd>Ctrl</kbd>+<kbd>C</kbd> o <kbd>Alt</kbd>+<kbd>1</kbd>). Si otro programa ya ocupa uno de tus atajos, Ajustes lo indica para que elijas otro.

## Privacidad

Tu historial del portapapeles nunca sale de tu equipo: sin cuentas, sin nube, sin telemetría. La única petición de red que hace Wincy es la comprobación de actualizaciones en GitHub Releases, que puedes desactivar.

Wincy **no** captura:

- el contenido que la aplicación de origen marca como privado con los formatos estándar del portapapeles de Windows `ExcludeClipboardContentFromMonitorProcessing`, `Clipboard Viewer Ignore` o `CanIncludeInClipboardHistory = 0` (lo hacen Bitwarden, 1Password, KeePassXC y los navegadores en modo privado);
- nada copiado desde una aplicación de la lista de **aplicaciones ignoradas**. Por defecto: Bitwarden, 1Password, KeePass, KeePassXC, Enpass, Dashlane, LastPass, NordPass y Proton Pass. Añade las tuyas en Ajustes por nombre de ejecutable (p. ej. `miboveda.exe`);
- el texto que **parece un secreto** (activado por defecto; Ajustes → **Ignorar datos confidenciales**): una clave privada PEM, un JSON Web Token, identificadores de clave de acceso de AWS, claves de GitHub, Slack, Stripe (en producción), Google API, OpenAI y Anthropic, o un número de tarjeta de pago (comprobado con el algoritmo de Luhn). Solo reconoce estos formatos exactos, así que el texto normal nunca se descarta por error; no garantiza que se detecte cualquier secreto;
- nada en absoluto mientras la captura esté **pausada** desde el menú de la bandeja.

Los elementos fijados se conservan hasta que los eliminas. El resto se recorta al tamaño de historial que elijas (1000 elementos por defecto) y, si eliges un plazo en Ajustes → **Borrar elementos antiguos**, se borra cuando lleva ese número de días sin copiarse ni pegarse (de 1 a 365; desactivada por defecto).

### Dónde se guardan tus datos

| Qué | Dónde |
|---|---|
| Base de datos del historial | `%APPDATA%\dev.wincy.app\wincy.db` (SQLite) |
| Imágenes copiadas y miniaturas | `%APPDATA%\dev.wincy.app\images\` |
| Iconos de aplicaciones | `%APPDATA%\dev.wincy.app\icons\` (un PNG pequeño por cada aplicación desde la que copiaste; se borra cuando no queda ningún elemento de esa aplicación) |
| Ajustes | `%APPDATA%\dev.wincy.app\settings.json` (la carpeta de configuración de la app) |
| Registros (logs) | `%LOCALAPPDATA%\dev.wincy.app\logs\` (rotan al llegar a 1 MB aprox.; nunca contienen lo que copias) |

**Ajustes → Abrir carpeta de datos** la abre en el Explorador. **Borrar historial** elimina todo excepto los elementos fijados. El texto reconocido en las imágenes y tus plantillas se guardan en la misma base de datos.

En la [versión portable](#versión-portable), todo lo anterior está en la carpeta `data` junto a `wincy.exe`.

### Exportar e importar

Ajustes → **Datos** → **Exportar…** guarda el historial y las plantillas en un archivo `.wincy.json`; con **Incluir imágenes** (activado por defecto) también van las imágenes copiadas, y el archivo ocupa más. Los ajustes no se exportan, porque son de cada PC.

**Importar…** lee uno de esos archivos y lo añade a tu historial actual. Lo que ya tienes no se duplica, los secretos se descartan si **Ignorar datos confidenciales** está activado y después el historial se recorta a su tamaño (los fijados se conservan). Los archivos que no son una exportación válida de Wincy se rechazan.

El archivo exportado contiene tu historial del portapapeles como texto sin cifrar. Guárdalo en un lugar seguro.

## Informar de un error

Wincy escribe un archivo de registro (consulta la tabla anterior; Ajustes → **Abrir carpeta de registros** la abre). El registro anota lo que ocurre, como una captura descartada o un atajo que no se pudo registrar, pero nunca lo que copias: ni el contenido de los elementos ni el texto reconocido.

Cuando [abras un informe de error](https://github.com/devnielo/wincy/issues/new?template=bug_report.yml), pulsa **Ajustes → Copiar diagnóstico** y pega el resultado. Incluye la versión de Wincy, la versión y compilación de Windows, tus ajustes (las aplicaciones ignoradas, solo su número), el número de elementos, si el OCR está disponible y las últimas ~200 líneas del registro. Léelo antes de publicarlo.

## Desinstalación

Configuración de Windows → Aplicaciones → Aplicaciones instaladas → **Wincy** → Desinstalar. El desinstalador ofrece borrar también los datos de la aplicación; para hacerlo a mano, elimina `%APPDATA%\dev.wincy.app` y `%LOCALAPPDATA%\dev.wincy.app`.

Versión portable: cierra Wincy desde la bandeja y borra su carpeta.

## Compilar desde el código fuente

Requisitos:

- [Rust](https://rustup.rs/) estable con la toolchain MSVC (`x86_64-pc-windows-msvc`; necesita la carga de trabajo "Desarrollo para el escritorio con C++" de Visual Studio Build Tools)
- [Node.js](https://nodejs.org/) 22.23.4 o superior (LTS actual)
- [pnpm](https://pnpm.io/installation)
- WebView2 (preinstalado en Windows 10/11)

```powershell
git clone https://github.com/devnielo/wincy.git
cd wincy
pnpm install
pnpm tauri dev      # ejecutar con recarga en caliente
pnpm tauri build    # instalador en src-tauri/target/release/bundle/nsis/
```

`pnpm tauri build` firma los artefactos del actualizador, así que necesita `TAURI_SIGNING_PRIVATE_KEY`. Para una compilación local, crea tu propia clave con `pnpm tauri signer generate -w "$env:USERPROFILE\.tauri\local.key"` y asigna a la variable el contenido de ese archivo. Una compilación firmada con tu propia clave no aceptará las actualizaciones oficiales.

## Estructura del proyecto

```
├── src/                 frontend React + TypeScript (paleta, ajustes)
├── src-tauri/           backend Rust (Tauri v2)
│   └── src/             escucha del portapapeles, almacenamiento SQLite, pegado, ventana, bandeja, ajustes
├── website/             sitio web Astro (GitHub Pages)
├── assets/logo.svg      logo maestro (los iconos de la app se generan a partir de él)
├── docs/
│   ├── ARCHITECTURE.md  contrato entre backend y frontend: comandos, eventos, tipos
│   ├── RELEASING.md     cómo se generan las versiones y las actualizaciones automáticas
│   └── SIGNING.md       firma Authenticode mediante SignPath Foundation
├── packaging/           plantillas del manifiesto de winget, README del zip portable
└── .github/             flujos de CI, release y Pages; plantillas de issues
```

## Tecnologías

- [Tauri v2](https://tauri.app/) y Rust: escucha del portapapeles Win32 (`AddClipboardFormatListener`), [rusqlite](https://github.com/rusqlite/rusqlite) (SQLite incluido), [enigo](https://github.com/enigo-rs/enigo) para pegar, [window-vibrancy](https://github.com/tauri-apps/window-vibrancy)
- React 19 y TypeScript, [HeroUI](https://www.heroui.com/), [Tailwind CSS 4](https://tailwindcss.com/), [TanStack Virtual](https://tanstack.com/virtual), [Fuse.js](https://www.fusejs.io/), [Zustand](https://zustand.docs.pmnd.rs/), iconos [Lucide](https://lucide.dev/)
- Índice de texto completo SQLite FTS5 para historiales grandes
- Instalador NSIS con actualizaciones automáticas firmadas mediante `tauri-plugin-updater`, y un zip portable

## Ideas para el futuro

Direcciones, no promesas. Abre un issue para hablarlo antes de empezar a trabajar.

- Un marcador de posición del cursor en las plantillas
- Reglas de pegado por aplicación y lista de "siempre texto sin formato"
- Cifrado opcional de la base de datos del historial
- Posición de la paleta "centro de la pantalla" y opciones para varios monitores
- Más idiomas
- Paquetes para winget y Scoop

## Política de firma de código

Cada versión se compila con GitHub Actions desde este repositorio público. Una vez aprobada, las versiones para Windows se firmarán: firma de código gratuita de [SignPath.io](https://about.signpath.io), certificado de [SignPath Foundation](https://signpath.org). Hasta entonces, las versiones no están firmadas.

- Autores y revisores: [@devnielo](https://github.com/devnielo)
- Aprobadores: [@devnielo](https://github.com/devnielo)

Todas las personas con estos roles deben usar autenticación multifactor.

**Privacidad:** este programa no transfiere información a otros sistemas en red salvo que lo pida expresamente el usuario o quien lo instala o utiliza. La única conexión es la comprobación de actualizaciones contra GitHub Releases, que puedes desactivar en Ajustes.

## Apoya el proyecto

Wincy es gratuito y open source, y lo seguirá siendo. Si te ahorra tiempo cada día, puedes [invitarme a un café](https://buymeacoffee.com/devnielo): ayuda a mantener el proyecto. Dar una estrella al repo y reportar fallos también ayuda.

## Contribuir

Las contribuciones son bienvenidas. Lee [CONTRIBUTING.md](CONTRIBUTING.md) (en inglés) para preparar el entorno y conocer las convenciones, y el [Código de conducta](CODE_OF_CONDUCT.md). Informa de los problemas de seguridad de forma privada como se describe en [SECURITY.md](SECURITY.md). El [registro de cambios](CHANGELOG.md) recoge las novedades de cada versión.

## Licencia

[MIT](LICENSE) © 2026 Wincy contributors

## Créditos

Inspirado en [Maccy](https://maccy.app/) (la sencillez), [Raycast](https://www.raycast.com/) (la paleta pensada para el teclado) y [Microsoft PowerToys](https://github.com/microsoft/PowerToys) (herramientas para usuarios avanzados de Windows). Hecho con [Tauri](https://tauri.app/).
