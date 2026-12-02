# KINGMAKER

**KINGMAKER — Play the World. Build the Future. Own Your Creation.**

KINGMAKER is being developed as a **web-first, AI-enabled, Web3 civilization world**: a persistent-feeling living world where people build nations, shape economies, discover technologies, interact with intelligent systems, and—once safely designed and implemented—use blockchain assets and a player economy.

The website remains the KINGMAKER project hub. Native iOS and Android distribution work is specifically for the existing **CROWN Mining app** (`mining.html`), not the nation-building game. See [the mining mobile build guide](MOBILE_APP_BUILD.md) and [store release plan](MOBILE_STORE_RELEASE_PLAN.md).

## The vision

KINGMAKER is intended to go beyond a conventional city-building game:

- **A living 3D world:** large, believable environments, terrain, oceans, forests, cities, infrastructure, weather, lighting, day/night cycles, citizens, vehicles, and visible world activity.
- **Nation-scale simulation:** populations, resources, production, trade, infrastructure, governments, diplomacy, rival nations, world events, and long-term consequences.
- **AI-driven world systems:** intelligent world directors, agents, characters, rival decision-making, dynamic events, and responsive systems. The current World Director and rival behavior are rule-based game systems; deeper AI integration is future work, not a current live capability.
- **Technology evolution:** research and technological progression that can change how a civilization produces, builds, moves, communicates, and lives—including advanced and futuristic eras.
- **Web3 ecosystem:** a planned wallet-connected experience, clearly defined KINGMAKER coin/token utility, blockchain-based ownership where appropriate, and a marketplace. These components are not live yet; chain, token design, custody model, and purchase flow must be decided before implementation.
- **Creator ownership:** a long-term direction in which creators can make, publish, and potentially own or trade eligible creations under transparent rules.

The visual target is a serious, high-fidelity next-generation world—not a cartoon presentation. The current browser 3D island is an early prototype and does **not** yet represent the intended final visual quality or world scale.

## Current prototype

The current playable prototype is a local, single-player browser game built with JavaScript and a small Node.js development server. It does not currently require an account, database, wallet, external AI service, or paid service.

### Run locally

Requirements: Node.js 20 or newer.

```sh
npm run dev
```

Open <http://127.0.0.1:4173>. The server only binds to loopback.

### Current systems

- **Advance World** resolves production and consumption, rival decisions, market supply and prices, diplomacy, agreements, conflicts, and world events.
- **Nation** lets you rename the nation, set its government, and build infrastructure.
- **Economy** lets you build industries; buy and sell food, materials, ore, and goods against shared finite world-market stock; and review the national income and wage ledger.
- **Diplomacy** lets you send aid, recall an envoy, offer agreements, and manage conflict.
- **Research** unlocks production and resilience effects.
- **Campaign** offers three scenarios with objectives, achievements, victory, and defeat.
- **World Director** provides local rule-based advice based on current game state.
- **Creator Studio** lets you publish designs into a bounded local market. Rival nations can adopt designs when their needs match, apply their effects, and pay capped in-game royalties.
- **Ground-level exploration** lets you follow a named resident at walking height, move with WASD / arrow keys or touch controls, click open terrain to walk, and inspect buildings and resource deposits. Resource panels let you establish finite extraction sites, pause/resume operating sites without losing reserve, and see the island stockpile or national reserve that receives output. Movement uses the existing terrain-aware pathfinder and does not create extra population.
- **3D World** opens a procedurally generated Standard nine-island or Expanded fifteen-island archipelago: the explorable home island plus six rival-held islands and two neutral islands. Outer islands have distinct terrain, ownership borders, flags and finite resource deposits. Players can claim neutral islands, develop them with saved buildings, districts, local roads and harbors, and connect player-controlled ports with shipping routes. Remote extraction feeds a bounded local stockpile; convoys transport food, materials, ore, power or science to another claimed island or the national home port after a distance-based travel time. Harbor upgrades increase cargo capacity, active routes add logistics and charge upkeep, and Integrated Logistics shortens travel and reduces upkeep. Convoy vessels and route arcs are rendered in the 3D archipelago. Rival territorial claims respect active alliances. Each rival capital now has persistent AI-owned economic facilities—farms, mines, workshops, markets, academies and power stations—with independent production ledgers, local population-based staffing, bounded stockpiles, input shortages, priority scheduling, autonomous construction/upgrades and cargo loading at rival ports. Captured rival facilities transfer into the player's construction roster with their level preserved. The civic and residential buildings in generated settlement profiles remain visual district structures, separate from these working facilities. Active bilateral trade agreements grant port access for tariff-priced cargo routes in either direction. Owned islands can recruit local garrisons and build up to three fortification levels; defensive walls, watchtowers and garrison barracks are rendered in the 3D world. Garrison manpower is capped by local population and recurring military upkeep is charged to the national economy. Hostile rivals autonomously reinforce targeted islands and may launch one counterattack within six turns after losing territory, using escaped garrison forces; island garrisons and fortifications decide whether the acquisition holds.
- **Territorial campaigns** let players target a rival-held island during an active diplomatic conflict. A three-turn power contest includes local population, development, harbor, garrison and fortification defenses; the home garrison contributes expeditionary strength, while rivals can reinforce the target during the campaign. Victory transfers the island, residents and infrastructure, while interrupted shipping routes preserve cargo in transit.
- **3D construction and roads** let players place buildings, districts and local roads on any player-controlled island. Buildings use the existing national construction costs; districts cost 20 materials and 30 credits, and road segments cost 8 materials and 12 credits. Remote residential districts grow that island's population, while connected districts contribute national production and logistics. All placements persist in validated local saves.
- **Citizen exploration** lets players select a visible resident on the home island, inspect their needs and memories, assign a terrain waypoint, and watch the resident walk there. The current location and active destination are saved; an interrupted journey resumes from its last confirmed location. Routes are recalculated with obstacle-aware pathfinding around major structures, prefer existing roads, and stay inside safe home-island terrain. Named residents on the home island and outer islands can be selected, inspected and given local exploration waypoints. Passenger manifests carry representative residents between owned harbors; they disappear from island walking scenes while at sea, appear on the moving 3D ferry, and receive a new territory and local position when they disembark. Resident identities and journeys persist alongside rival-owned facilities in schema 25; schema 22 introduced independent player facility ledgers and manual production pause/resume, schema 23 added saved production priorities, and schema 24 adds rival facility economies and levelled facility capacity. These agents remain representative samples and never add to aggregate population totals.
- **Save export/import** moves a versioned JSON save between browsers.

All current game values are simulated and have no real-world or financial value. No cryptocurrency, token, wallet connection, real-money purchase, or on-chain ownership is currently implemented.

## Release 1.0 commitment

KINGMAKER now has a fixed Release 1.0 scope and evidence-based ship checklist. Work is prioritized against the playable web-game promise and release gates; new features do not take priority over failing tests, stability, browser verification, security, deployment, and playtesting. See the [KINGMAKER Release 1.0 plan](docs/RELEASE-1.0.md) for the must-ship scope, exclusions, launch gates, build order, and live-operations requirements.

## Product direction and milestones

1. **Foundation and quality:** stabilize the simulation, saves, controls, responsive web experience, and automated tests.
2. **Next-generation world:** establish the visual/technical foundation for high-fidelity environments, scalable terrain, realistic lighting, animation, population activity, and world streaming. Evaluate whether the current Three.js prototype remains suitable or whether a more capable 3D runtime is needed.
3. **AI world:** move from rule-based behavior toward clearly scoped AI agents and world systems, with deterministic safeguards and transparent player controls.
4. **Technology and civilization depth:** expand technology eras and make research visibly transform the world and its systems.
5. **Web3 architecture:** finalize the purpose and distinction of any coin and token, chain selection, wallet model, asset ownership rules, marketplace design, security review, and applicable legal/compliance requirements.
6. **Web3 implementation:** only after the design and security gates are approved, build and test wallet connection, on-chain features, and purchase flows. Never expose private keys or seed phrases to the game or its support systems.
7. **Web release:** prepare a secure, scalable web deployment and staged public launch.
8. **Mining app mobile release:** package only the CROWN Mining app for iOS and Android with Capacitor, validate the real mining/account flows, test real devices, and complete Apple/Google review gates.

## Run quality checks

```sh
npm run check
npm test
```

The engine is in `src/engine.js`; the browser interface is in `src/app.js`; automated rules tests are in `tests/engine.test.js`.

See [gameplay rules](docs/gameplay.md) and the [AI, 3D, and Web3 vision](docs/ai-3d-web3-vision.md). For the planned external-agent integration and current read-only discovery endpoints, see the [AI Agent Gateway](docs/AI-AGENT-GATEWAY.md).

## Save data

Current saves use schema version 25. The importer validates bounded creator publications, adoption and royalty ledgers, event records, response choices, campaign phase progress, placed 3D world objects, levelled per-facility production ledgers, operating states and priority settings, rival-owned facilities and local production ledgers, archipelago territories, ownership, local populations, persistent remote resident identities and island waypoints, per-island garrisons, fortifications and validated counterattack history, harbor levels, stockpiles, shipping routes and finite resource deposits before replacing the active game. It migrates original v0.3 saves and development schemas 1 through 24. Older campaigns receive deterministic island territories and remote deposits derived from their existing world seed, while existing home-island extraction progress is preserved. Previous national population is retained as home-island population and existing residents on player-owned islands are added to the national total. Active world effects, creator progression, processed event IDs, campaign progress, and structured history persist in saves. Automatic local saves keep a previous safe copy for recovery. Export backups regularly if you clear browser storage or change devices.

## Development status

The current development branch includes three local campaigns, six rival nations, research, diplomacy, territorial campaigns, a deterministic nine-island archipelago, neutral-territory claims, finite resource extraction, shipping, named resident exploration and passenger journeys, ground-level resident-follow controls, named workplace assignments, independent player and rival facility ledgers, saved production pause/resume, priority-based local input allocation, and autonomous rival facility construction and upgrades. Larger generated regions, deeper city-scale simulation, free-roam first-person exploration and tactical battles remain future work. Desktop and mobile acceptance, balance review, visual-performance validation, Web3 architecture and release verification remain outstanding. KINGMAKER is in active development and is not a finished release.


## Passenger ferry logistics

Claimed islands with operational harbors can be connected by one-way passenger ferry services. Convoys move up to 12–24 residents according to harbor levels, preserve national population while at sea, protect garrison manpower and return passengers to a surviving player port if the destination is captured. Active routes cost 2 credits per turn, reduced to 1 by Integrated Logistics. Each convoy also stores a manifest of named representative residents: those agents board the ferry, are hidden from island walking scenes while at sea, appear as passengers on the moving vessel, and are reassigned to the destination island on arrival. These visual agents do not alter aggregate population totals. Manifests and resident territory assignments were introduced in schema 20 and remain compatible with schema 24; older in-transit routes migrate with empty named manifests.


## Remote island exploration

The save stores deterministic named resident agents for outer islands, alongside the founding home-island citizens. Ferry manifests can move these agents between player-controlled ports without duplicating population. On islands controlled by the player, select a resident and assign a local exploration waypoint. Residents follow an island-centered, obstacle-aware route that respects generated terrain, placed buildings, fortifications and local roads. Arrival updates the saved location, activity and memory. These named agents are representative individuals; they do not add to territory or national population counts. Schema 24 preserves schema 22 resident records and facility ledgers, retains schema 23 production priorities and adds rival facility economies; schema 21 and earlier saves default existing placed facilities to enabled production.


## Independent facility economy

Placed facilities keep independent production ledgers and can be paused or resumed directly from the ground-level inspector. Paused facilities consume no inputs and produce no output; resuming restores the prior workforce and local supply-chain behaviour. Named workers must arrive and remain eligible before contributing output; factories consume local materials, ore and power, while remote facilities store goods and credits on their island for later shipment. Operating state, inputs, outputs, staffing and shortages persist with the campaign save.


## Facility production priorities

Each placed facility can be assigned low, normal or high production priority from its ground-level inspector. When facilities on the same island compete for shared local inputs or storage, higher-priority facilities are processed first; the priority changes allocation order only and never creates resources or bypasses shortages. New facilities default to normal priority. Schema 24 validates and persists the setting; schema 22 and earlier saves migrate existing facilities to normal priority.


## Generated settlements and rival city growth

Every outer island now renders a deterministic settlement derived from its saved development level. Settlement profiles expose a hamlet-to-metropolis tier, visible building count, district focus and capital status; the 3D scene places a civic hall, homes, specialist buildings and connecting lanes on the island's actual terrain. Rival nations invest 45 materials and 70 credits in one settlement every fourth turn when food, stability and treasury conditions allow. Each investment raises local development by six, which can grow the visible settlement without adding population or inventing resources. Captured settlements remain attached to their territory, and the existing development field keeps older saves compatible without a schema migration.
