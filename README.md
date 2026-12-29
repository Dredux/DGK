# DGK Minecraft — landing estática

Sitio estático para el servidor de Minecraft DGK Survival: https://dgk-mc.pages.dev/.

No usa framework ni backend propio. El proyecto está hecho con HTML, CSS y JavaScript modular, y el contenido visible se alimenta desde APIs públicas y ficheros del propio repositorio.

La interfaz está en español, usa un tema claro/oscuro con persistencia en localStorage, fuentes autoalojadas y un estilo brutalista monocromo.

## Qué hay aquí

La página principal reúne estas piezas:

- Cabecera con estado del servidor, IP copiable y acceso a Discord.
- Presentación breve del modpack y enlace a la sección de releases.
- Novedades cargadas desde `news/index.json` y ficheros Markdown del repo.
- Releases del modpack obtenidas desde GitLab Releases.
- Guía de instalación para CurseForge y acceso al servidor.
- Normas y FAQ del servidor.
- Botón de tema, favicon adaptativo y metadatos OG/Twitter para compartir.

## Stack y datos

| Área | Fuente / implementación |
|------|--------------------------|
| Hosting | Cloudflare Pages (`dgk-mc.pages.dev`, build `npm ci && npm run build` → `dist/`) |
| Sitio | HTML estático con módulos ES en `assets/js/` |
| Estado del servidor | API de mcsrvstat.us |
| Releases | GitLab Releases API |
| Novedades | `news/index.json` + Markdown renderizado con marked.js |
| Tema | `localStorage` + atributo `data-theme` |
| Modpack | CI de GitLab que comprime `mods/` y publica un release |

El repositorio GitLab debe permanecer público para que el frontend pueda leer releases y noticias sin autenticación.

## Estructura del proyecto

```
.
├── index.html
├── about.html
├── 404.html
├── _headers
├── README.md
├── mods/
├── news/
│   ├── index.json
│   └── *.md
├── assets/
│   ├── css/styles.css
│   ├── fonts/
│   ├── img/
│   └── js/
│       ├── main.js
│       ├── intro.js
│       ├── news.js
│       ├── releases.js
│       ├── status.js
│       ├── address.js
│       ├── servers.js
│       ├── theme.js
│       └── typing.js
└── scripts/
    ├── generate-og.js
    ├── verify.js
    └── notify-news-discord.js
```

## Cómo funciona

- `index.html` define la estructura principal y los metadatos.
- `assets/js/main.js` orquesta el arranque y activa cada módulo cuando el DOM está listo.
- `assets/js/status.js` consulta el estado del servidor y refresca cada 60 segundos.
- `assets/js/address.js` copia la IP del servidor y anima el botón de unión.
- `assets/js/news.js` lee el manifiesto de noticias y renderiza Markdown con marked.js.
- `assets/js/releases.js` consume GitLab Releases y muestra los archivos descargables.
- `assets/js/servers.js` contiene la configuración activa del servidor.
- `assets/js/theme.js` gestiona el cambio de tema y el favicon.
- `assets/js/typing.js` anima el texto de la cabecera.

## Despliegue

### Cloudflare

El despliegue principal se gestiona en **Cloudflare Pages** (`dgk-mc.pages.dev`) conectado al repositorio. El comando de build (`npm ci && npm run build`) genera `dist/` solo con los archivos públicos necesarios:

- `index.html`
- `404.html`
- `robots.txt`
- `_headers`
- `assets/`

El directorio `mods/` no se publica en el sitio. Se mantiene en el repositorio porque la CI de GitLab lo usa para generar el ZIP del modpack.

### GitLab CI

El archivo `.gitlab-ci.yml` tiene dos stages:

- **`notify`**: en `main`, ejecuta `scripts/notify-news-discord.js` para enviar a Discord un aviso de las nuevas noticias añadidas.
- **`release`**: cuando se crea un tag, comprime `mods/`, publica el ZIP como release y envía la notificación a Discord y, si está configurado, un email a través de Make.

No hace falta configurar un token personal para la parte de releases: el flujo usa `CI_JOB_TOKEN`.  
Para las notificaciones, es necesario definir la variable `DISCORD_WEBHOOK_URL` en la configuración del proyecto (Settings → CI/CD → Variables). Si también quieres enviar correos desde Make, añade `MAKE_WEBHOOK_URL` y haz que tu escenario reciba el payload JSON para transformarlo en email.

## Operación diaria

### Añadir o actualizar un mod

```bash
cp /ruta/al/mod-nuevo.jar mods/
git add mods/mod-nuevo.jar
git commit -m "Añade mod nuevo"
git push
```

El sitio no necesita rebuild para mostrar el cambio en la lista de mods, pero sí necesita que el repositorio esté actualizado para que el ZIP del release incluya el archivo nuevo.

### Publicar una release del modpack

```bash
git tag v1.3.0
git push --tags
```

La pipeline genera el ZIP de `mods/`, lo publica y deja la release lista para que `assets/js/releases.js` la muestre en la web. El enlace canónico de descarga que comparte la CI con Discord sale de esa misma release y no debe dejarse como placeholder ni depender de un ID de job fijo.

### Publicar una noticia

1. Añade un archivo Markdown en `news/`, por ejemplo `2026-07-25-parche.md`.
2. Registra el archivo en `news/index.json` con su título y fecha.
3. Haz commit y push a `main`.

Al hacerlo, la pipeline ejecutará el job `notify-discord-news`, que detectará el nuevo archivo y enviará un embed a Discord con el título, un extracto y un enlace a la sección de novedades de la web.

### Cambiar el servidor activo

Edita `assets/js/servers.js`. Ahí se define el servidor activo, su dirección y si la web debe mostrar las secciones de modpack y releases.

Si cambia la dirección real del servidor, revisa también `assets/js/status.js` y `assets/js/main.js`.

### Regenerar la imagen OG

```bash
node scripts/generate-og.js
```

El script usa solo módulos nativos de Node y vuelve a generar `assets/img/og-image.png`.

### Verificar el proyecto

```bash
node scripts/verify.js
```

Este chequeo valida estructura HTML, enlaces, módulos JS y recursos estáticos esperados.

## Desarrollo local

No hay build frontend ni instalación de dependencias. Puedes abrirlo con cualquier servidor estático:

```bash
npx serve .
# o
python -m http.server 8080
```

Después abre http://localhost:8080/.

Ten en cuenta que el sitio consulta APIs externas de GitLab y mcsrvstat.us, así que para pruebas reales conviene usar HTTPS o un entorno que no bloquee contenido mixto.

## Archivos que probablemente editarás

- `index.html` para el copy principal, metadatos y estructura de secciones.
- `assets/css/styles.css` para el diseño visual.
- `assets/js/main.js` para el arranque y la coordinación de módulos.
- `assets/js/status.js` para el endpoint y refresco del estado.
- `assets/js/address.js` para la lógica de copia de IP.
- `assets/js/news.js` para el comportamiento de novedades.
- `assets/js/releases.js` para la lista de releases.
- `assets/js/servers.js` para la configuración del servidor activo.
- `news/index.json` y los Markdown de `news/` para publicar noticias.
- `scripts/generate-og.js` si cambias el título o la dirección visible en la imagen OG.

## Archivos que no deberías tocar normalmente

- `public/_headers` salvo que cambie la política de cabeceras o caché.
- `scripts/verify.js` salvo que cambie la estructura que valida.
- `404.html` salvo que quieras cambiar la página de error.

## Notas

- El sitio no usa backend propio.
- `mods/` forma parte del repositorio aunque no se publique en la web.
- Si cambias el nombre visible del servidor o su IP, revisa el HTML y los módulos de arranque para mantener coherencia.
- La variable `DISCORD_WEBHOOK_URL` debe estar configurada en GitLab para que los envíos funcionen.
- Si quieres correos automáticos vía Make, define también `MAKE_WEBHOOK_URL`.