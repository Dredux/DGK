// DGK Iron Edition - Recetas sin Nether, End, Blaze Burner ni Encantamientos
ServerEvents.recipes(event => {
  // 1. Eliminar recetas bloqueadas por temática (sin encantamientos, sin End, sin Blaze Burner)
  event.remove({ output: 'minecraft:enchanting_table' })
  event.remove({ output: 'minecraft:ender_chest' })
  event.remove({ output: 'minecraft:ender_eye' })
  event.remove({ output: 'create:empty_blaze_burner' })
  event.remove({ output: 'create:blaze_burner' })
  event.remove({ output: 'create:blaze_cake' })
  event.remove({ output: 'create:blaze_cake_base' })

  // 2. Soporte de pociones (Brewing Stand) sin Blaze Rod
  event.remove({ output: 'minecraft:brewing_stand' })
  event.shaped('minecraft:brewing_stand', [
    ' C ',
    ' I ',
    'SSS'
  ], {
    C: 'minecraft:copper_ingot',
    I: 'minecraft:iron_ingot',
    S: '#minecraft:stone_crafting_materials'
  }).id('dgk_iron:brewing_stand_no_blaze')

  // 3. Polvo de Blaze (reactivo térmico/alquímico) sin Blazes
  event.shapeless('4x minecraft:blaze_powder', [
    'minecraft:magma_block',
    'minecraft:gunpowder',
    'minecraft:charcoal'
  ]).id('dgk_iron:blaze_powder_alchemical')

  // 4. Sustituir Netherrack por Magma Block en recetas de Create (y molienda a Cinder Flour)
  event.replaceInput({ mod: 'create' }, 'minecraft:netherrack', 'minecraft:magma_block')
  event.recipes.create.crushing(
    [
      'create:cinder_flour',
      CreateItem.of('create:cinder_flour', 0.5)
    ],
    'minecraft:magma_block'
  ).id('dgk_iron:cinder_flour_from_magma')

  // 5. Recetas "heated" de Create adaptadas usando Magma Block como sustituto del Blaze Burner
  // (El Magma Block actúa como catalizador térmico reutilizable en el Basin sin requerir Blaze Burner)
  event.remove({ id: 'create:mixing/brass_ingot' })
  event.recipes.create.mixing(
    ['2x create:brass_ingot', 'minecraft:magma_block'],
    ['#c:ingots/copper', '#c:ingots/zinc', 'minecraft:magma_block']
  ).id('dgk_iron:mixing_brass_with_magma')

  event.remove({ id: 'create:mixing/lava_from_cobble' })
  event.recipes.create.mixing(
    [Fluid.of('minecraft:lava', 50)],
    ['minecraft:cobblestone', 'minecraft:magma_block']
  ).id('dgk_iron:mixing_lava_with_magma')

  event.remove({ id: 'create:mixing/chocolate' })
  event.recipes.create.mixing(
    [Fluid.of('create:chocolate', 250), 'minecraft:magma_block'],
    [Fluid.of('minecraft:milk', 250), 'minecraft:sugar', 'minecraft:cocoa_beans', 'minecraft:magma_block']
  ).id('dgk_iron:mixing_chocolate_with_magma')

  event.remove({ id: 'create:mixing/chocolate_melting' })
  event.recipes.create.mixing(
    [Fluid.of('create:chocolate', 250), 'minecraft:magma_block'],
    ['create:bar_of_chocolate', 'minecraft:magma_block']
  ).id('dgk_iron:mixing_chocolate_melting_with_magma')

  event.remove({ id: 'create:mixing/tea' })
  event.recipes.create.mixing(
    [Fluid.of('create:tea', 500), 'minecraft:magma_block'],
    [Fluid.of('minecraft:water', 250), Fluid.of('minecraft:milk', 250), Ingredient.of('#minecraft:leaves'), 'minecraft:magma_block']
  ).id('dgk_iron:mixing_tea_with_magma')

  event.remove({ id: 'create:mixing/honey' })
  event.recipes.create.mixing(
    [Fluid.of('create:honey', 1000), 'minecraft:magma_block'],
    ['minecraft:honey_block', 'minecraft:magma_block']
  ).id('dgk_iron:mixing_honey_with_magma')

  // 6. Traveler's Backpack: eliminar mejoras mágicas/Nether y skins de Nether, End o mobs desactivados
  const blockedTravelersBackpacks = [
    'travelersbackpack:magnet_upgrade',
    'travelersbackpack:netherite_tier_upgrade',
    'travelersbackpack:blaze',
    'travelersbackpack:creeper',
    'travelersbackpack:dragon',
    'travelersbackpack:end',
    'travelersbackpack:enderman',
    'travelersbackpack:ghast',
    'travelersbackpack:magma_cube',
    'travelersbackpack:nether',
    'travelersbackpack:netherite',
    'travelersbackpack:skeleton',
    'travelersbackpack:warden',
    'travelersbackpack:wither'
  ]
  blockedTravelersBackpacks.forEach(item => {
    event.remove({ output: item })
  })

  // 7. Legendary Survival Overhaul: desbloquear Cantimplora Grande y Abrigos Térmicos T2/T3 sin Nether ni End
  event.replaceInput(
    { id: 'legendarysurvivaloverhaul:large_canteen' },
    'minecraft:netherite_scrap',
    'minecraft:diamond'
  )

  const lsoTier2Coats = [
    'legendarysurvivaloverhaul:cooling_coat_2',
    'legendarysurvivaloverhaul:heating_coat_2',
    'legendarysurvivaloverhaul:thermal_coat_2'
  ]
  lsoTier2Coats.forEach(id => {
    event.replaceInput({ id: id }, 'minecraft:blaze_rod', 'minecraft:blaze_powder')
  })

  const lsoTier3Coats = [
    'legendarysurvivaloverhaul:cooling_coat_3',
    'legendarysurvivaloverhaul:heating_coat_3',
    'legendarysurvivaloverhaul:thermal_coat_3'
  ]
  lsoTier3Coats.forEach(id => {
    event.replaceInput({ id: id }, 'minecraft:end_rod', 'create:brass_ingot')
    event.replaceInput({ id: id }, 'minecraft:netherite_ingot', 'create:sturdy_sheet')
  })

  // 8. Membrana de Phantom: usos realistas en supervivencia (vendajes reforzados y cuero tratado)
  event.shapeless('2x legendarysurvivaloverhaul:bandage', [
    'minecraft:phantom_membrane',
    'legendarysurvivaloverhaul:healing_herbs'
  ]).id('dgk_iron:bandage_from_phantom_membrane')

  event.shapeless('minecraft:leather', [
    'minecraft:phantom_membrane',
    'minecraft:phantom_membrane'
  ]).id('dgk_iron:leather_from_phantom_membrane')
})
