// DGK Iron Edition - Loot temático de apocalipsis en Lost Cities y estructuras del Overworld
// Inyecta suministros médicos (LSO), munición/armas raras (TaCZ) y componentes de ingeniería (Create)
// manteniendo la escasez hardcore mediante pesos vacíos.

LootJS.lootTables(event => {
  const cityTables = [
    'lostcities:chests/lostcitychest',
    'lostcities:chests/raildungeonchest'
  ]

  cityTables.forEach(tableId => {
    const table = event.getLootTable(tableId)

    // 1. Suministros médicos y supervivencia (LSO)
    table.createPool(pool => {
      pool.rolls(1)
      pool.addEntry(LootEntry.empty().withWeight(45))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:plaster').setCount([1, 3]).withWeight(16))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:bandage').setCount([1, 2]).withWeight(14))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:canteen').withWeight(8))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:tonic').withWeight(7))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:morphine').withWeight(5))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:medkit').withWeight(5))
    })

    // 2. Munición, pólvora y piezas mecánicas
    table.createPool(pool => {
      pool.rolls(1)
      pool.addEntry(LootEntry.empty().withWeight(50))
      pool.addEntry(LootEntry.of('minecraft:gunpowder').setCount([2, 5]).withWeight(14))
      pool.addEntry(LootEntry.of(Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]')).setCount([8, 18]).withWeight(12))
      pool.addEntry(LootEntry.of(Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:45acp"}]')).setCount([6, 14]).withWeight(8))
      pool.addEntry(LootEntry.of(Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:12g"}]')).setCount([4, 8]).withWeight(6))
      pool.addEntry(LootEntry.of(Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:556x45"}]')).setCount([6, 12]).withWeight(5))
      pool.addEntry(LootEntry.of('create:brass_ingot').setCount([1, 3]).withWeight(5))
    })

    // 3. Hallazgo raro: armas ligeras de supervivencia (~12% de probabilidad por cofre)
    table.createPool(pool => {
      pool.rolls(1)
      pool.addEntry(LootEntry.empty().withWeight(88))
      pool.addEntry(LootEntry.of(Item.of('tacz:modern_kinetic_gun[minecraft:custom_data={GunFireMode:"SEMI",GunId:"tacz:glock_17"}]')).withWeight(4))
      pool.addEntry(LootEntry.of(Item.of('tacz:modern_kinetic_gun[minecraft:custom_data={GunFireMode:"SEMI",GunId:"tacz:m1911"}]')).withWeight(3))
      pool.addEntry(LootEntry.of(Item.of('tacz:modern_kinetic_gun[minecraft:custom_data={GunFireMode:"SEMI",GunId:"tacz:db_short"}]')).withWeight(3))
      pool.addEntry(LootEntry.of(Item.of('tacz:modern_kinetic_gun[minecraft:custom_data={GunFireMode:"AUTO",GunId:"tacz:uzi"}]')).withWeight(2))
    })
  })

  // Estructuras subterráneas y templos: botín táctico y de expedición
  const structureTables = [
    'minecraft:chests/abandoned_mineshaft',
    'minecraft:chests/simple_dungeon',
    'minecraft:chests/stronghold_corridor',
    'minecraft:chests/stronghold_crossing',
    'minecraft:chests/desert_pyramid',
    'minecraft:chests/jungle_temple'
  ]

  structureTables.forEach(tableId => {
    const table = event.getLootTable(tableId)
    table.createPool(pool => {
      pool.rolls(1)
      pool.addEntry(LootEntry.empty().withWeight(55))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:bandage').setCount([1, 2]).withWeight(12))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:tonic').withWeight(7))
      pool.addEntry(LootEntry.of('legendarysurvivaloverhaul:medkit').withWeight(4))
      pool.addEntry(LootEntry.of(Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]')).setCount([8, 16]).withWeight(8))
      pool.addEntry(LootEntry.of(Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:762x39"}]')).setCount([6, 12]).withWeight(6))
      pool.addEntry(LootEntry.of('create:brass_ingot').setCount([1, 3]).withWeight(5))
      pool.addEntry(LootEntry.of('create:precision_mechanism').withWeight(3))
    })
  })
})
