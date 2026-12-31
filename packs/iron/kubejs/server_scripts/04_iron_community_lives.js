// DGK Iron Edition - Sistema de Vidas de Comunidad (estilo Project Zomboid)
// - Vidas compartidas por todo el servidor.
// - Mientras queden vidas (> 0): al morir definitivamente (tras Hardcore Revival),
//   se resta 1 vida al pool y reapareces como "nuevo superviviente" (tu loot queda en tu cadáver/zombie).
// - Cada 20 días de mundo (2 ciclos de Horda) sobrevividos: +1 vida (hasta el máximo).
// - Con 0 vidas: las muertes pasan a espectador definitivo -> si caen todos, EXTINCIÓN (reset de temporada).

const INITIAL_LIVES = 8
const MAX_LIVES = 8
const DAYS_PER_BONUS_LIFE = 20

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

ServerEvents.loaded(event => {
  getLives(event.server)
})

// Mostrar estado al conectarse
PlayerEvents.loggedIn(event => {
  const server = event.server
  const lives = getLives(server)
  const day = getDay(server)
  const color = lives === 0 ? '§c' : (lives <= 2 ? '§e' : '§a')
  event.player.tell(`§8[§cDGK Iron§8] §7Día §f${day} §8| ${color}❤ Vidas de comunidad: §l${lives}/${MAX_LIVES} §7(usa §f/vidas§7)`)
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
        const day = getDay(server)
        server.tell('§4§l══════════════════════════════════════════')
        server.tell(`§4§l☠ EXTINCIÓN TOTAL — DÍA ${day} ☠`)
        server.tell('§cTodos los supervivientes han caído. Fin de la temporada.')
        server.tell('§7(Un admin puede reiniciar la temporada con reset_iron_season.sh)')
        server.tell('§4§l══════════════════════════════════════════')
        console.log(`[DGK_IRON_EXTINCTION] All online survivors fell on day ${day}.`)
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

// Recompensa de +1 vida cada 20 días sobrevividos (2 ciclos de Horda)
let ironTickCounter = 0
ServerEvents.tick(event => {
  ironTickCounter++
  if (ironTickCounter < 1200) return // comprobar cada 60 segundos
  ironTickCounter = 0

  const server = event.server
  const day = getDay(server)
  const data = server.persistentData
  const lastBonusDay = data.getInt('iron_last_bonus_day')

  if (day >= lastBonusDay + DAYS_PER_BONUS_LIFE) {
    const newMilestone = Math.floor(day / DAYS_PER_BONUS_LIFE) * DAYS_PER_BONUS_LIFE
    data.putInt('iron_last_bonus_day', newMilestone)
    let lives = getLives(server)
    if (lives < MAX_LIVES) {
      lives = lives + 1
      data.putInt('iron_lives', lives)
      server.tell(`§8[§cDGK Iron§8] §a★ ¡Día ${day} alcanzado! La comunidad gana §l+1 vida §a(§f${lives}/${MAX_LIVES}§a).`)
    }
  }
})

// Comandos: /vidas (todos) y /vidas_set <n> (solo OP)
ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event

  event.register(
    Commands.literal('vidas')
      .executes(ctx => {
        const src = ctx.source
        const server = src.server
        const lives = getLives(server)
        const data = server.persistentData
        const day = getDay(server)
        const nextBonus = data.getInt('iron_last_bonus_day') + DAYS_PER_BONUS_LIFE
        const deaths = data.getInt('iron_total_deaths')
        src.sendSuccess(
          Text.of(`§8[§cDGK Iron§8] §a❤ Vidas: §f§l${lives}/${MAX_LIVES} §8| §7Día: §f${day} §8| §7+1 vida en día §f${nextBonus} §8| §7Muertes totales: §c${deaths}`),
          false
        )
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
})
