// DGK Iron Edition - Alquimia realista (solo pociones explicables sin magia)
// Permitidas: Curación, Rapidez, Visión Nocturna, Apnea, Salto y Debilidad (para curar aldeanos zombies)
MoreJS.registerPotionBrewing(event => {
  const disallowedPotions = [
    'minecraft:strength',
    'minecraft:long_strength',
    'minecraft:strong_strength',
    'minecraft:regeneration',
    'minecraft:long_regeneration',
    'minecraft:strong_regeneration',
    'minecraft:fire_resistance',
    'minecraft:long_fire_resistance',
    'minecraft:invisibility',
    'minecraft:long_invisibility',
    'minecraft:slow_falling',
    'minecraft:long_slow_falling',
    'minecraft:turtle_master',
    'minecraft:long_turtle_master',
    'minecraft:strong_turtle_master',
    'minecraft:poison',
    'minecraft:long_poison',
    'minecraft:strong_poison',
    'minecraft:harming',
    'minecraft:strong_harming',
    'minecraft:slowness',
    'minecraft:long_slowness',
    'minecraft:strong_slowness',
    'minecraft:wind_charged',
    'minecraft:weaving',
    'minecraft:oozing',
    'minecraft:infested',
    'minecraft:luck'
  ]

  disallowedPotions.forEach(potionId => {
    event.removePotionBrewing({ output: potionId })
  })
})
