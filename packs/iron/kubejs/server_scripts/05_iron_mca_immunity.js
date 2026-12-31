// DGK Iron Edition - Inmunidad inicial durante configuración de personaje MCA Reborn
// - Mientras PlayerSaveData.get(player).isEntityDataSet() sea false, el jugador es
//   invulnerable a todo daño, mantiene hambre/saturación y limpia infección de The Hordes.
// - Al finalizar la configuración de MCA, mantiene 10 segundos de cortesía antes de
//   desactivar la protección.
// - Medidas de seguridad al conectar y desconectar para evitar que nadie quede invulnerable.

const MCAPlayerSaveData = Java.tryLoadClass('net.conczin.mca.server.world.data.PlayerSaveData')
const GRACE_PERIOD_MS = 10000

function isMcaConfigured(player) {
  if (!MCAPlayerSaveData) return true
  try {
    var saveData = MCAPlayerSaveData.get(player)
    if (!saveData) return true
    return Boolean(saveData.isEntityDataSet())
  } catch (err) {
    console.warn(`[DGK_IRON_MCA_IMMUNITY] Error leyendo PlayerSaveData para ${player.username}: ${err}`)
    return true
  }
}

function enableProtection(player, notify) {
  player.setInvulnerable(true)
  player.persistentData.putBoolean('iron_mca_protected', true)
  player.persistentData.putLong('iron_mca_grace_until', 0)
  if (notify) {
    player.tell('§8[§cDGK Iron§8] §a🛡 Protección inicial activa mientras configuras tu personaje de MCA.')
  }
}

function disableProtection(player, notify) {
  player.setInvulnerable(false)
  player.persistentData.putBoolean('iron_mca_protected', false)
  player.persistentData.putLong('iron_mca_grace_until', 0)
  if (notify) {
    player.tell('§8[§cDGK Iron§8] §c⚠ Tu protección inicial ha terminado. ¡Buena suerte!')
  }
}

function applySafeBuffs(server, player) {
  player.potionEffects.add('minecraft:resistance', 45, 4, false, false)
  player.potionEffects.add('minecraft:saturation', 45, 0, false, false)
  if (player.potionEffects.isActive('hordes:infected')) {
    server.runCommandSilent(`effect clear ${player.username} hordes:infected`)
  }
}

PlayerEvents.loggedIn(event => {
  const player = event.player
  const server = event.server
  if (!player || !server) return

  // Esperar 10 ticks (0.5 s) para que MCA Reborn inicialice PlayerSaveData/Destiny
  // (cubierto por los 3 s de inmunidad de spawn vanilla)
  server.scheduleInTicks(10, () => {
    if (!player.isAlive()) return
    if (!isMcaConfigured(player)) {
      enableProtection(player, true)
      applySafeBuffs(server, player)
    } else if (player.persistentData.getBoolean('iron_mca_protected') || player.isInvulnerable()) {
      disableProtection(player, false)
    }
  })
})

PlayerEvents.loggedOut(event => {
  const player = event.player
  if (!player) return
  if (player.persistentData.getBoolean('iron_mca_protected') || player.isInvulnerable()) {
    disableProtection(player, false)
  }
})

let mcaImmunityTickCounter = 0
ServerEvents.tick(event => {
  mcaImmunityTickCounter++
  if (mcaImmunityTickCounter < 20) return // comprobar cada 1 segundo
  mcaImmunityTickCounter = 0

  const server = event.server
  const now = Date.now()

  server.players.forEach(player => {
    if (!player || !player.isAlive()) return

    const configured = isMcaConfigured(player)
    const isProtected = player.persistentData.getBoolean('iron_mca_protected')
    const graceUntil = Number(player.persistentData.getLong('iron_mca_grace_until'))

    if (!configured) {
      if (!isProtected) {
        enableProtection(player, true)
      } else if (!player.isInvulnerable()) {
        player.setInvulnerable(true)
      }
      applySafeBuffs(server, player)
    } else if (isProtected) {
      if (graceUntil <= 0) {
        player.persistentData.putLong('iron_mca_grace_until', now + GRACE_PERIOD_MS)
        player.tell('§8[§cDGK Iron§8] §e🛡 Personaje configurado. Tu protección inicial terminará en §f§l10 segundos§e.')
        applySafeBuffs(server, player)
      } else if (now >= graceUntil) {
        disableProtection(player, true)
      } else {
        if (!player.isInvulnerable()) {
          player.setInvulnerable(true)
        }
        applySafeBuffs(server, player)
      }
    }
  })
})
