// DGK Iron Edition - Sistema de Vidas de Comunidad (estilo Project Zomboid)
// - Vidas compartidas por todo el servidor.
// - Mientras queden vidas (> 0): al morir definitivamente (tras Hardcore Revival),
//   se resta 1 vida al pool y reapareces como "nuevo superviviente" (tu loot queda en tu cadáver/zombie).
// - Cada 20 días de mundo (2 ciclos de Horda) sobrevividos: +1 vida (hasta el máximo).
// - Con 0 vidas: las muertes pasan a espectador definitivo -> si caen todos, EXTINCIÓN:
//   cuenta atrás de 60s y wipe automático (borrado directo por defecto, o archivado en Oracle Cloud con /wipe_archive).

const INITIAL_LIVES = 8
const MAX_LIVES = 8
const DAYS_PER_BONUS_LIFE = 20
const WIPE_COUNTDOWN_SECONDS = 60
const WIPE_TRIGGER_FILE = 'iron_wipe_trigger.json'

const wipeState = {
  active: false,
  secondsLeft: 0,
  day: 0,
  tickAccum: 0
}

function getDay(server) {
  return Math.floor(Number(server.overworld().getDayTime()) / 24000)
}

function getLives(server) {
  const data = server.persistentData
  if (!data.contains('iron_lives')) {
    data.putInt('iron_lives', INITIAL_LIVES)
    data.putInt('iron_last_bonus_day', getDay(server))
    data.putInt('iron_total_deaths', 0)
  }
  return data.getInt('iron_lives')
}

function isArchiveArmed(server) {
  return Boolean(server.persistentData.getBoolean('iron_wipe_archive'))
}

function startWipeCountdown(server, extinctionDay) {
  if (wipeState.active) return
  wipeState.active = true
  wipeState.secondsLeft = WIPE_COUNTDOWN_SECONDS
  wipeState.day = extinctionDay
  wipeState.tickAccum = 0

  const archiveMode = isArchiveArmed(server)
    ? '§barchivando el mundo en Oracle Cloud antes del wipe'
    : '§cborrado directo sin archivar'

  server.tell('§4§l══════════════════════════════════════════')
  server.tell(`§4§l☠ EXTINCIÓN TOTAL — DÍA ${extinctionDay} ☠`)
  server.tell('§cTodos los supervivientes han caído. Fin de la temporada.')
  server.tell(`§e⏳ Wipe automático en §f§l${WIPE_COUNTDOWN_SECONDS} segundos §7(${archiveMode}§7).`)
  server.tell('§7OPs: §f/wipe_cancel §7para abortar §8| §f/wipe_archive §7para archivar en Oracle Cloud')
  server.tell('§4§l══════════════════════════════════════════')
  console.log(`[DGK_IRON_EXTINCTION] All online survivors fell on day ${extinctionDay}. Wipe countdown started (${WIPE_COUNTDOWN_SECONDS}s).`)
}

function triggerAutomaticWipe(server) {
  const shouldArchive = isArchiveArmed(server)
  const triggerDay = wipeState.day
  const totalDeaths = server.persistentData.getInt('iron_total_deaths')

  wipeState.active = false
  wipeState.secondsLeft = 0
  wipeState.tickAccum = 0
  server.persistentData.putBoolean('iron_wipe_archive', false)

  if (shouldArchive) {
    server.tell('§8[§cDGK Iron§8] §b📦 Iniciando archivado en Oracle Cloud y wipe de temporada...')
  } else {
    server.tell('§8[§cDGK Iron§8] §4§l⚠ Iniciando wipe de temporada (borrado directo)...')
  }

  const payload = {
    archive: shouldArchive,
    day: triggerDay,
    deaths: totalDeaths,
    triggeredAt: Date.now()
  }

  try {
    JsonIO.write(WIPE_TRIGGER_FILE, JsonIO.parseRaw(JSON.stringify(payload)))
    console.log(`[DGK_IRON_WIPE_TRIGGER] Trigger written (${WIPE_TRIGGER_FILE}) archive=${shouldArchive} day=${triggerDay}`)
  } catch (err) {
    console.error(`[DGK_IRON_WIPE_TRIGGER] Failed to write trigger file: ${err}`)
    server.tell('§8[§cDGK Iron§8] §cError al generar la señal de wipe automático. Avisa a un administrador.')
  }
}

ServerEvents.loaded(event => {
  getLives(event.server)
})

// Mostrar estado al conectarse
PlayerEvents.loggedIn(event => {
  const server = event.server
  const lives = getLives(server)
  const loginDay = getDay(server)
  const color = lives === 0 ? '§c' : (lives <= 2 ? '§e' : '§a')
  event.player.tell(`§8[§cDGK Iron§8] §7Día §f${loginDay} §8| ${color}❤ Vidas de comunidad: §l${lives}/${MAX_LIVES} §7(usa §f/vidas§7)`)
  if (wipeState.active) {
    event.player.tell(`§8[§cDGK Iron§8] §c⏳ Wipe automático en curso: §f§l${wipeState.secondsLeft}s §7restantes.`)
  }
})

// Al morir definitivamente un jugador (cuando expira Hardcore Revival o acepta su destino)
EntityEvents.death('player', event => {
  const player = event.entity
  const server = event.server
  if (!player || !server) return

  let lives = getLives(server)
  const data = server.persistentData
  data.putInt('iron_total_deaths', data.getInt('iron_total_deaths') + 1)

  if (lives > 0) {
    lives = lives - 1
    data.putInt('iron_lives', lives)
    player.persistentData.putBoolean('iron_new_survivor', true)

    server.tell(`§8[§cDGK Iron§8] §c☠ ${player.username} ha caído. §7Vidas de comunidad restantes: §f§l${lives}/${MAX_LIVES}`)
    if (lives === 0) {
      server.tell('§8[§cDGK Iron§8] §4§l⚠ ¡NO QUEDAN VIDAS DE COMUNIDAD! §cLa próxima muerte será definitiva.')
    }
  } else {
    player.persistentData.putBoolean('iron_new_survivor', false)
    server.tell(`§8[§cDGK Iron§8] §4☠ ${player.username} ha muerto definitivamente (0 vidas restantes).`)

    // Comprobar si queda algún superviviente vivo online tras pasar a espectador
    server.scheduleInTicks(20, () => {
      let aliveCount = 0
      server.players.forEach(p => {
        if (!p.isSpectator() && p.isAlive()) {
          aliveCount++
        }
      })
      if (aliveCount === 0 && server.players.size() > 0) {
        const extinctionDay = getDay(server)
        startWipeCountdown(server, extinctionDay)
      }
    })
  }
})

// Si el jugador consumió una vida del pool, devolverlo de espectador a supervivencia como "nuevo superviviente"
PlayerEvents.respawned(event => {
  const player = event.player
  const server = event.server
  if (!player || !server) return

  if (player.persistentData.getBoolean('iron_new_survivor')) {
    player.persistentData.putBoolean('iron_new_survivor', false)
    server.scheduleInTicks(5, () => {
      server.runCommandSilent(`gamemode survival ${player.username}`)
      player.setXp(0)
      player.tell('§8[§cDGK Iron§8] §eHas llegado a la zona como un nuevo superviviente. §7Tu antiguo equipo quedó en tu cadáver.')
    })
  }
})

// Tick del servidor: cuenta atrás de wipe + recompensa de +1 vida cada 20 días sobrevividos
let ironTickCounter = 0
ServerEvents.tick(event => {
  const server = event.server

  // Gestión de cuenta atrás de wipe automático (1 vez por segundo = 20 ticks)
  if (wipeState.active) {
    wipeState.tickAccum++
    if (wipeState.tickAccum >= 20) {
      wipeState.tickAccum = 0
      wipeState.secondsLeft--

      if (wipeState.secondsLeft <= 0) {
        triggerAutomaticWipe(server)
      } else if (
        wipeState.secondsLeft === 30 ||
        wipeState.secondsLeft === 15 ||
        wipeState.secondsLeft === 10 ||
        wipeState.secondsLeft <= 5
      ) {
        const modeTag = isArchiveArmed(server) ? '§b[Con archivado]' : '§c[Borrado directo]'
        server.tell(`§8[§cDGK Iron§8] §e⏳ Wipe automático en §f§l${wipeState.secondsLeft}s §7${modeTag}`)
      }
    }
  }

  // Recompensa de +1 vida cada 20 días sobrevividos (comprobar cada 60 segundos)
  ironTickCounter++
  if (ironTickCounter < 1200) return
  ironTickCounter = 0

  const tickDay = getDay(server)
  const data = server.persistentData
  const lastBonusDay = data.getInt('iron_last_bonus_day')

  if (tickDay >= lastBonusDay + DAYS_PER_BONUS_LIFE) {
    const newMilestone = Math.floor(tickDay / DAYS_PER_BONUS_LIFE) * DAYS_PER_BONUS_LIFE
    data.putInt('iron_last_bonus_day', newMilestone)
    let lives = getLives(server)
    if (lives < MAX_LIVES) {
      lives = lives + 1
      data.putInt('iron_lives', lives)
      server.tell(`§8[§cDGK Iron§8] §a★ ¡Día ${tickDay} alcanzado! La comunidad gana §l+1 vida §a(§f${lives}/${MAX_LIVES}§a).`)
    }
  }
})

// Comandos: /vidas (todos), /vidas_set <n>, /wipe_cancel y /wipe_archive (solo OP)
ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event

  event.register(
    Commands.literal('vidas')
      .executes(ctx => {
        const src = ctx.source
        const server = src.server
        const lives = getLives(server)
        const data = server.persistentData
        const cmdDay = getDay(server)
        const nextBonus = data.getInt('iron_last_bonus_day') + DAYS_PER_BONUS_LIFE
        const deaths = data.getInt('iron_total_deaths')
        let msg = `§8[§cDGK Iron§8] §a❤ Vidas: §f§l${lives}/${MAX_LIVES} §8| §7Día: §f${cmdDay} §8| §7+1 vida en día §f${nextBonus} §8| §7Muertes totales: §c${deaths}`
        if (wipeState.active) {
          const archiveText = isArchiveArmed(server) ? 'con archivado' : 'sin archivar'
          msg += ` §8| §e⏳ Wipe en §f§l${wipeState.secondsLeft}s §7(${archiveText})`
        }
        src.sendSuccess(Text.of(msg), false)
        return 1
      })
  )

  event.register(
    Commands.literal('vidas_set')
      .requires(src => src.hasPermission(2))
      .then(
        Commands.argument('cantidad', Arguments.INTEGER.create(event))
          .executes(ctx => {
            const src = ctx.source
            const server = src.server
            const amount = Math.max(0, Math.min(MAX_LIVES, Arguments.INTEGER.getResult(ctx, 'cantidad')))
            getLives(server)
            server.persistentData.putInt('iron_lives', amount)
            server.tell(`§8[§cDGK Iron§8] §eUn administrador ha ajustado las vidas de comunidad a §f§l${amount}/${MAX_LIVES}§e.`)
            return 1
          })
      )
  )

  event.register(
    Commands.literal('wipe_cancel')
      .requires(src => src.hasPermission(2))
      .executes(ctx => {
        const src = ctx.source
        const server = src.server
        const wasActive = wipeState.active
        const wasArchived = isArchiveArmed(server)

        wipeState.active = false
        wipeState.secondsLeft = 0
        wipeState.tickAccum = 0
        server.persistentData.putBoolean('iron_wipe_archive', false)

        if (wasActive) {
          server.tell('§8[§cDGK Iron§8] §a✔ Wipe automático cancelado por un administrador.')
          console.log('[DGK_IRON_WIPE_CANCEL] Automatic wipe countdown cancelled by OP.')
        } else if (wasArchived) {
          src.sendSuccess(Text.of('§8[§cDGK Iron§8] §eArchivado previo al wipe desactivado (no había ninguna cuenta atrás en curso).'), false)
        } else {
          src.sendSuccess(Text.of('§8[§cDGK Iron§8] §7No hay ningún wipe automático en curso.'), false)
        }
        return 1
      })
  )

  event.register(
    Commands.literal('wipe_archive')
      .requires(src => src.hasPermission(2))
      .executes(ctx => {
        const src = ctx.source
        const server = src.server
        server.persistentData.putBoolean('iron_wipe_archive', true)

        if (wipeState.active) {
          server.tell(`§8[§cDGK Iron§8] §b📦 Un administrador ha activado el archivado en Oracle Cloud. El mundo se archivará antes del wipe (§f§l${wipeState.secondsLeft}s§b).`)
        } else {
          src.sendSuccess(
            Text.of('§8[§cDGK Iron§8] §b📦 Archivado en Oracle Cloud activado para el próximo wipe automático. §7(Usa §f/wipe_cancel §7para desactivarlo).'),
            false
          )
        }
        console.log('[DGK_IRON_WIPE_ARCHIVE] Archive-before-wipe enabled by OP.')
        return 1
      })
  )
})
