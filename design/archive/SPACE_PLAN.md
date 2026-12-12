# Emberveil: Beyond the Veil (space expansion plan)

Nothing here is built yet. This is the proposed scope, waiting for your approval.

## Honest notes first

- **"Hyperrealistic"**: procedural three.js code (what the walk-in city uses) can reach a polished, stylized physically based look: real lighting, bloom, shadows, reflections. Photoreal ships and people need real 3D art. Two ways to get there:
  1. You supply or buy glTF models (Sketchfab, CGTrader, Kenney/Quaternius CC0 packs), and I build the loaders and material setup so they drop straight in.
  2. Stay fully procedural: consistent and fast to iterate, but stylized.

  I'd build every system so it works procedurally and swaps in your models whenever they're available.
- **Ships**: I'll use generic hull classes (frigate, destroyer, cruiser and so on) with original designs and names, not EVE's ships, factions or art.
- **Avatar**: an adult woman, petite and elegant, with tasteful outfits. Wardrobe categories: dresses, armor suits, flight suits, casual, athletic, sleepwear and underwear (shown modestly, the way a mainstream game's wardrobe would). Physique sliders: height, body fat 2–35%, musculature, shoulders/hips, plus face presets. A procedural figure will look like a stylized doll. A believable woman needs a rigged model, e.g. from VRoid Studio or Ready Player Me (free, exports glTF), which I'd load and drive from the sliders.

## Phases

| Phase | What you get | Size |
|---|---|---|
| **1. Spaceport and Fleet** | A Spaceport building in the city (3D, editable like the rest). A hangar UI with an upgrade ladder: Corvette → Frigate → Destroyer → Cruiser → Battlecruiser → Battleship → Carrier → Dreadnought → Supercarrier, plus logistics: Shuttle → Hauler → Freighter → Jump Freighter → Bulk Carrier. Simple fitting: 3–6 slots (weapon / shield / engine / cargo / utility) with clear stats (hull, shield, speed, cargo, firepower, jump range). | Large |
| **2. Star map and travel** | A new layer above the realm map: a sector with planets, moons, nebulae, a black hole and anomalies. Plot a course from the cockpit; warp travel takes real game time; peaceful NPC traffic (traders, miners, patrols) flies the lanes. | Large |
| **3. Orbital stations and colonies** | Every planet has a station you dock at first: your ship parks in a secure bay where you can repair, refit and resupply. From there you descend to found a colony city (reusing the 3D city system with a biome per planet: ice, desert, ocean, volcanic, jungle). | Large |
| **4. Walkable ship interiors** | First-person / third-person walking inside your flagship: bridge with a cockpit seat (sit down → travel UI), corridors, hangar deck, engineering, master quarters. **Portal pads** teleport between decks on big hulls. Interior size scales with hull class. | Very large |
| **5. Avatar and wardrobe** | Character creator (sliders above) and a wardrobe in the master quarters with a mirror view; outfits auto-swap by scene (flight suit in the cockpit, armor on away missions, casual at the station) unless you lock one. | Large (depends on art source) |
| **6. Planet missions** | Each planet has a mission chain with unique rewards: rare hull blueprints, module types, outfits, city decor. | Medium, ongoing |

Phases 1–3 are the core gameplay loop. Phases 4–5 are the "Warframe ship" layer.

## New feature ideas (your call, none built)

1. **Captain's Log**: an auto-written journal of your voyages, battles and diplomacy, readable from the bridge.
2. **Fleet Doctrine**: save fitting presets and apply them to every ship of a class in one click.
3. **Trade Lanes**: AI kingdoms from the realm map become spacefaring powers. Your diplomacy stances carry over, so allies escort you and enemies blockade.
4. **Salvage Fields**: battle wreckage persists in space; send haulers to recover modules.
5. **Living Station**: stations have their own small economy and reputation; regulars greet you, docking fees drop as standing rises.
6. **Photo Mode**: free camera, depth of field, time-of-day and filter controls for the city, ships and your captain.
7. **Ship Interior Decorating**: place furniture and trophies in your quarters with the same drag/snap/undo editor as the city.

## Questions for you

1. Do you want to supply 3D models (or let me use free CC0 packs), or stay fully procedural for now?
2. Which phase first? I'd suggest Phase 1 + 2 together (Spaceport + star map) so the loop is playable.
3. Which of the 7 ideas above do you want in?
4. First-person, third-person, or switchable when walking around ships?
