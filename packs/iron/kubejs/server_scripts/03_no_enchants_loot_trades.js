// DGK Iron Edition - Cero encantamientos y limpieza de loot/tradeos (cofres, pesca Tide 2, aldeanos MCA)

// 1. Limpiar loot tables globales (cofres, pesca, estructuras, mobs)
LootJS.modifiers(event => {
  event.addTableModifier(/.*/)
    .removeLoot('minecraft:enchanted_book')
    .removeLoot('minecraft:totem_of_undying')
    .removeLoot('minecraft:ender_pearl')
    .removeLoot('minecraft:ender_eye')
    .modifyLoot(ItemFilter.ENCHANTED, item => {
      item.remove('minecraft:enchantments')
      return item
    })
})

// 2. Limpiar tradeos de aldeanos (vanilla + MCA Reborn)
MoreJS.villagerTrades(event => {
  const bannedOutputs = [
    'minecraft:enchanted_book',
    'minecraft:ender_pearl',
    'minecraft:ender_eye',
    'minecraft:glowstone',
    'minecraft:experience_bottle'
  ]

  event.forEachTrades(trade => {
    const out = trade.output
    if (!out) return
    if (bannedOutputs.includes(out.id) || out.enchanted) {
      trade.remove()
    }
  })
})

// 3. Limpiar tradeos del Comerciante Errante
MoreJS.wandererTrades(event => {
  event.removeTrades({ output: 'minecraft:enchanted_book' })
})

// 4. Eliminar encantamientos del equipo de mobs al spawnear o cargar
// (conserva armaduras y armas sin encantar para mantener estética y dificultad sin drops mágicos)
const IronDataComponents = Java.tryLoadClass('net.minecraft.core.component.DataComponents')
const IronEquipmentSlot = Java.tryLoadClass('net.minecraft.world.entity.EquipmentSlot')

if (IronDataComponents && IronEquipmentSlot) {
  var ironEquipmentSlots = IronEquipmentSlot.values()

  EntityEvents.spawned(event => {
    const entity = event.entity
    if (!entity || !entity.isLiving() || entity.isPlayer()) return

    for (let i = 0; i < ironEquipmentSlots.length; i++) {
      let stack = entity.getItemBySlot(ironEquipmentSlots[i])
      if (!stack || stack.isEmpty()) continue
      if (stack.isEnchanted()) {
        stack.remove(IronDataComponents.ENCHANTMENTS)
      }
      if (stack.has(IronDataComponents.STORED_ENCHANTMENTS)) {
        stack.remove(IronDataComponents.STORED_ENCHANTMENTS)
      }
    }
  })
}
