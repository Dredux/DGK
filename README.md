# DGK Minecraft — landing estática

Sitio estático para el servidor de Minecraft DGK Survival: [https://dgk.he4d.net/](https://dgk.he4d.net/).
No usa framework ni backend propio. El proyecto está hecho con HTML, CSS y JavaScript modular, y el contenido visible se alimenta desde APIs públicas y ficheros del propio repositorio.

La interfaz está en español, usa un tema claro/oscuro con persistencia en `localStorage`, fuentes autoalojadas y un estilo brutalista monocromo.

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
| --- | --- |
| Hosting | Cloudflare Workers Assets mediante `wrangler.jsonc` |
| Sitio | HTML estático con módulos ES en `assets/js/` |
| Estado del servidor | API de [mcsrvstat.us](https://mcsrvstat.us) |
| Releases | GitLab Releases API |
| Novedades | `news/index.json` + Markdown renderizado con `marked.js` |
| Tema | `localStorage` + atributo `data-theme` |
| Modpack | CI de GitLab que comprime `mods/` y publica un release |

El repositorio GitLab debe permanecer público para que el frontend pueda leer releases y noticias sin autenticación.

## Estructura del proyecto

```text
.
├── index.html
├── about.html
├── 404.html
├── _headers
├── wrangler.jsonc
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
    └── verify.js
```

## Cómo funciona

- [index.html](index.html) define la estructura principal y los metadatos.
- [assets/js/main.js](assets/js/main.js) orquesta el arranque y activa cada módulo cuando el DOM está listo.
- [assets/js/status.js](assets/js/status.js) consulta el estado del servidor y refresca cada 60 segundos.
- [assets/js/address.js](assets/js/address.js) copia la IP del servidor y anima el botón de unión.
- [assets/js/news.js](assets/js/news.js) lee el manifiesto de noticias y renderiza Markdown con `marked.js`.
- [assets/js/releases.js](assets/js/releases.js) consume GitLab Releases y muestra los archivos descargables.
- [assets/js/servers.js](assets/js/servers.js) contiene la configuración activa del servidor.
- [assets/js/theme.js](assets/js/theme.js) gestiona el cambio de tema y el favicon.
- [assets/js/typing.js](assets/js/typing.js) anima el texto de la cabecera.

## Despliegue

### Cloudflare

El despliegue principal se define en [wrangler.jsonc](wrangler.jsonc). El comando de build crea `dist/` y copia solo los archivos públicos necesarios:

- `index.html`
- `404.html`
- `robots.txt`
- `_headers`
- `assets/`

El directorio `mods/` no se publica en el sitio. Se mantiene en el repositorio porque la CI de GitLab lo usa para generar el ZIP del modpack.

### GitLab CI

El archivo [\.gitlab-ci.yml](.gitlab-ci.yml) tiene dos responsabilidades:

1. En `main`, purga la caché de Cloudflare.
2. En tags, comprime `mods/`, publica el ZIP como artefacto/release y envía la notificación correspondiente.

No hace falta configurar un token personal para la parte de releases: el flujo usa `CI_JOB_TOKEN`.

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

La pipeline genera el ZIP de `mods/`, lo publica y deja la release lista para que [assets/js/releases.js](assets/js/releases.js) la muestre en la web. El enlace canónico de descarga que comparte la CI con Discord sale de esa misma release y no debe dejarse como placeholder ni depender de un ID de job fijo.

### Publicar una noticia

1. Añade un archivo Markdown en `news/`, por ejemplo `2026-07-25-parche.md`.
2. Registra el archivo en [news/index.json](news/index.json).
3. Haz commit y push.

#### Notificaciones a Discord

Se ha añadido una job en la CI que envía una notificación a Discord cuando se detecta una nueva noticia en `news/`.

- **Variable requerida:** añade `DISCORD_WEBHOOK_URL` en Settings → CI/CD → Variables (protegida).  
- **Opcional:** `SITE_URL` para que el enlace apunte al sitio público (por defecto `https://dgk.he4d.net`).  
- **Qué detecta:** archivos nuevos `news/*.md` añadidos al commit y nuevas entradas registradas en `news/index.json`.
- **Formato:** la job envía un embed por cada noticia (máx. 10 embeds por mensaje); incluye título, fecha (si existe), extracto (primer párrafo) y enlace al archivo raw del commit en GitLab o al `SITE_URL` si está configurado.

Prueba rápida:

1. Crea `news/2026-07-XX-test.md` con contenido de prueba.
2. Añade la entrada correspondiente en `news/index.json`.
3. `git add news/2026-07-XX-test.md news/index.json && git commit -m "Prueba: notificación Discord" && git push origin main`
4. En GitLab, revisa la pipeline y el job `notify-discord-news`. Si la variable `DISCORD_WEBHOOK_URL` está configurada, deberías ver el mensaje en el canal de Discord.

Notas operativas:

- La notificación se envía desde la CI (sin servidor adicional).  
- Si no quieres notificaciones automáticas, elimina o desactiva `DISCORD_WEBHOOK_URL` en las variables de CI.  
- Si prefieres notificar también ediciones, puedo ajustar el script para detectar modificaciones además de adiciones.

### Cambiar el servidor activo

Edita [assets/js/servers.js](assets/js/servers.js). Ahí se define el servidor activo, su dirección y si la web debe mostrar las secciones de modpack y releases.

Si cambia la dirección real del servidor, revisa también [assets/js/status.js](assets/js/status.js) y [assets/js/main.js](assets/js/main.js).

### Regenerar la imagen OG

```bash
node scripts/generate-og.js
```

El script usa solo módulos nativos de Node y vuelve a generar [assets/img/og-image.png](assets/img/og-image.png).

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

Después abre `http://localhost:8080/`.

Ten en cuenta que el sitio consulta APIs externas de GitLab y mcsrvstat.us, así que para pruebas reales conviene usar HTTPS o un entorno que no bloquee contenido mixto.

## Archivos que probablemente editarás

- [index.html](index.html) para el copy principal, metadatos y estructura de secciones.
- [assets/css/styles.css](assets/css/styles.css) para el diseño visual.
- [assets/js/main.js](assets/js/main.js) para el arranque y la coordinación de módulos.
- [assets/js/status.js](assets/js/status.js) para el endpoint y refresco del estado.
- [assets/js/address.js](assets/js/address.js) para la lógica de copia de IP.
- [assets/js/news.js](assets/js/news.js) para el comportamiento de novedades.
- [assets/js/releases.js](assets/js/releases.js) para la lista de releases.
- [assets/js/servers.js](assets/js/servers.js) para la configuración del servidor activo.
- [news/index.json](news/index.json) y los Markdown de `news/` para publicar noticias.
- [scripts/generate-og.js](scripts/generate-og.js) si cambias el título o la dirección visible en la imagen OG.

## Archivos que no deberías tocar normalmente

- [wrangler.jsonc](wrangler.jsonc) salvo que cambie el flujo de despliegue.
- [_headers](_headers) salvo que cambie la política de cabeceras o caché.
- [scripts/verify.js](scripts/verify.js) salvo que cambie la estructura que valida.
- [404.html](404.html) salvo que quieras cambiar la página de error.

## Notas

- El sitio no usa backend propio.
- `mods/` forma parte del repositorio aunque no se publique en la web.
- Si cambias el nombre visible del servidor o su IP, revisa el HTML y los módulos de arranque para mantener coherencia.
