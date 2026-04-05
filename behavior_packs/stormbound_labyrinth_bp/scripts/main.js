import { world, system, EquipmentSlot } from "@minecraft/server";

console.warn("Stormbound Labyrinth Add-on Scripts Initialized.");

// ==========================
// ⚡ Storm Blade Logic
// ==========================
world.afterEvents.entityHitEntity.subscribe((event) => {
    const { damagingEntity, hitEntity } = event;
    if (!damagingEntity || !hitEntity) return;

    if (damagingEntity.typeId === "minecraft:player") {
        const inventory = damagingEntity.getComponent("inventory");
        const equippable = damagingEntity.getComponent("equippable");

        if (equippable) {
            const mainhand = equippable.getEquipment(EquipmentSlot.Mainhand);
            if (mainhand && mainhand.typeId === "stormbound:storm_blade") {
                // Strike lightning at the hit entity's location
                const loc = hitEntity.location;
                damagingEntity.dimension.spawnEntity("minecraft:lightning_bolt", loc);
            }
        }
    }
});

// ==========================
// 👾 Boss Phases (Storm Dragon)
// ==========================
system.runInterval(() => {
    // We check players in dimensions, then grab nearby dragons to process their phase
    for (const player of world.getAllPlayers()) {
        const dragons = player.dimension.getEntities({ type: "stormbound:storm_dragon", location: player.location, maxDistance: 100 });
        for (const dragon of dragons) {
            const healthComp = dragon.getComponent("health");
            if (!healthComp) continue;

            const hpPercent = healthComp.currentValue / healthComp.defaultMaxValue;
            let phase = dragon.getDynamicProperty("boss_phase") || 1;

            if (hpPercent <= 0.3 && phase < 3) {
                // Phase 3: Teleport and shockwave
                dragon.setDynamicProperty("boss_phase", 3);
                player.sendMessage("§cThe Storm Dragon becomes enraged!");
                dragon.dimension.createExplosion(dragon.location, 3, { breaksBlocks: false });

                // Teleport to a random safe nearby spot
                dragon.teleport({
                    x: dragon.location.x + (Math.random() * 20 - 10),
                    y: dragon.location.y + 10,
                    z: dragon.location.z + (Math.random() * 20 - 10)
                });
            } else if (hpPercent <= 0.6 && phase < 2) {
                // Phase 2: Lightning Rain
                dragon.setDynamicProperty("boss_phase", 2);
                player.sendMessage("§eThe Storm Dragon calls down the tempest!");
                for (let i = 0; i < 5; i++) {
                    const loc = {
                        x: player.location.x + (Math.random() * 10 - 5),
                        y: player.location.y,
                        z: player.location.z + (Math.random() * 10 - 5)
                    };
                    dragon.dimension.spawnEntity("minecraft:lightning_bolt", loc);
                }
            }
        }
    }
}, 40); // Check every 2 seconds

// ==========================
// 🧩 Puzzle System - Levers
// ==========================
world.afterEvents.playerInteractWithBlock.subscribe((event) => {
    const { block, player } = event;
    // Example puzzle trigger: If the player interacts with a specific block type (e.g. redstone lamp for lighting puzzle)
    if (block.typeId === "minecraft:lever") {
        // Here we'd check coordinates of levers for a combination, simplified for brevity:
        const x = block.location.x;
        // player.sendMessage(`Lever at ${x} flipped!`);
    }

    // Dungeon Key Door unlocking
    if (block.typeId === "minecraft:iron_door") {
        const inv = player.getComponent("inventory");
        const equippable = player.getComponent("equippable");
        if (equippable) {
            const mainhand = equippable.getEquipment(EquipmentSlot.Mainhand);
            if (mainhand && mainhand.typeId === "stormbound:dungeon_key") {
                player.sendMessage("§aYou unlocked the door!");
                block.setPermutation(block.permutation.withState("open_bit", true));
                // Consume key logic could go here
            } else {
                player.sendMessage("§cThis door requires a Dungeon Key.");
            }
        }
    }
});

// ==========================
// 👸 Princess Rescue
// ==========================
world.afterEvents.playerInteractWithEntity.subscribe((event) => {
    if (event.target.typeId === "stormbound:princess_npc") {
        const player = event.player;
        player.sendMessage("§bPrincess: Thank you for saving me! Here is a blessing.");
        player.runCommandAsync("function rescue_buff");

        // Remove princess or mark as rescued
        event.target.triggerEvent("minecraft:entity_despawn");
    }
});

