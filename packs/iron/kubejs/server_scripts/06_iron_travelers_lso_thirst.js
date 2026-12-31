// DGK Iron Edition - Puente Traveler's Backpack (Manguera) <-> Legendary Survival Overhaul (Sed)
// - Intercepta HoseEvent.Drink cuando el fluido es agua ('minecraft:water').
// - Cancela WaterEffect de Traveler's Backpack (que otorgaba Regeneración en biomas cálidos).
// - Drena 250 mB (1 botella) del tanque activo, apaga el fuego si procede y aplica hidratación
//   en LSO como agua cruda/sin purificar (+3 hidratación, 0.0 saturación, 75% de efecto Sed 30s)
//   para mantener intacta la mecánica de purificar agua en cantimploras.

const HoseDrinkEvent = Java.tryLoadClass('com.tiviacz.travelersbackpack.api.event.HoseEvent$Drink')
const AttachmentUtils = Java.tryLoadClass('com.tiviacz.travelersbackpack.capability.AttachmentUtils')
const TanksUpgrade = Java.tryLoadClass('com.tiviacz.travelersbackpack.inventory.upgrades.tanks.TanksUpgrade')
const FluidAction = Java.tryLoadClass('net.neoforged.neoforge.fluids.capability.IFluidHandler$FluidAction')
const BuiltInRegistries = Java.tryLoadClass('net.minecraft.core.registries.BuiltInRegistries')
const ThirstUtil = Java.tryLoadClass('sfiomn.legendarysurvivaloverhaul.api.thirst.ThirstUtil')
const JsonMobEffect = Java.tryLoadClass('sfiomn.legendarysurvivaloverhaul.api.data.json.JsonMobEffect')
const Collections = Java.tryLoadClass('java.util.Collections')

if (HoseDrinkEvent && AttachmentUtils && TanksUpgrade && FluidAction && BuiltInRegistries && ThirstUtil && JsonMobEffect && Collections) {
  NativeEvents.onEvent(HoseDrinkEvent, event => {
    var fluidStack = event.getFluid()
    if (!fluidStack || fluidStack.isEmpty()) return

    var fluidId = String(BuiltInRegistries.FLUID.getKey(fluidStack.getFluid()))
    if (fluidId !== 'minecraft:water') return

    // Cancelar WaterEffect vanilla de Traveler's Backpack (sin Regeneración)
    event.setCanceled(true)

    var level = event.getLevel()
    var player = event.getPlayer()
    if (!level || level.isClientSide() || !player) return

    // Drenar 250 mB (equivalente a 1 botella) del tanque seleccionado
    try {
      if (AttachmentUtils.isWearingBackpack(player)) {
        var wrapper = AttachmentUtils['getBackpackWrapper(net.minecraft.world.entity.player.Player,int[])'](
          player,
          AttachmentUtils.UPGRADES_ONLY.get()
        )
        var optUpgrade = wrapper.getUpgradeManager().getUpgrade(TanksUpgrade)
        if (optUpgrade.isPresent()) {
          var hoseStack = player.getUseItem()
          var tank = hoseStack.getItem().getSelectedFluidTank(hoseStack, optUpgrade.get())
          if (tank && tank.getFluidAmount() >= 250) {
            tank['drain(int,net.neoforged.neoforge.fluids.capability.IFluidHandler$FluidAction)'](250, FluidAction.EXECUTE)
          }
        }
      }
    } catch (err) {
      console.warn(`[DGK_IRON_HOSE_LSO] Error drenando tanque: ${err}`)
    }

    // Apagar fuego si el jugador está ardiendo
    if (player.isOnFire()) {
      player.clearFire()
    }

    // Hidratar en LSO como agua sin purificar (+3 hidratación, 0.0 saturación, 75% de Sed 30s)
    try {
      ThirstUtil['takeDrink(net.minecraft.world.entity.player.Player,int,float,java.util.List)'](
        player,
        3,
        0.0,
        Collections.singletonList(new JsonMobEffect('legendarysurvivaloverhaul:thirst', 0.75, 600, 0))
      )
    } catch (err) {
      console.warn(`[DGK_IRON_HOSE_LSO] Error aplicando hidratación LSO: ${err}`)
    }
  })
}
