(function (root, factory) {
  const engine = factory();
  if (typeof module === "object" && module.exports) module.exports = engine;
  if (root) root.KingmakerEngine = engine;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SAVE_VERSION = 25;
  const CREATOR_EFFECTS = {
    "City Design": { label: "+25 population capacity", capacity: 25 },
    Building: { label: "+2 materials per turn", production: { materials: 2 } },
    Technology: { label: "+2 science per turn", production: { science: 2 } },
    Business: { label: "+4 credits income per turn", production: { credits: 4 } },
    Artwork: { label: "+1 stability per turn", stability: 1 },
    "World Lore": { label: "+1 influence per turn", influence: 1 }
  };
  const CREATOR_COMMISSION_COST = { credits: 30, materials: 12 };
  const MAX_COMMISSIONED_CREATIONS = 3;
  const MAX_CREATOR_PUBLICATIONS = 500;
  const MAX_CREATOR_ADOPTIONS = MAX_CREATOR_PUBLICATIONS * 6;
  const MAX_CREATOR_ROYALTY_PER_USE = 10;
  const MAX_CREATOR_ROYALTIES = MAX_CREATOR_ADOPTIONS * MAX_CREATOR_ROYALTY_PER_USE;
  const RESOURCE_LIMIT = 1_000_000;
  const RESOURCE_KEYS = ["food", "materials", "ore", "goods", "credits", "science", "power", "influence"];
  const MARKET_RESOURCES = ["food", "materials", "ore", "goods", "power"];
  const RESOURCE_SITE_COST = Object.freeze({ materials: 35, credits: 55 });
  const RESOURCE_SITE_OUTPUT = Object.freeze({
    "Fertile soil": { food: 4 },
    Iron: { ore: 4 },
    Copper: { ore: 3 },
    Coal: { power: 3 },
    Timber: { materials: 3 },
    Stone: { materials: 2 },
    "Fresh water": { food: 2 },
    "Rare crystals": { science: 2 }
  });
  const RESOURCE_SITE_TYPES = Object.freeze(Object.keys(RESOURCE_SITE_OUTPUT));
  const RIVAL_FACILITY_TYPES = Object.freeze(["farm", "mine", "workshop", "factory", "market", "academy", "power"]);
  const SHIPPING_RESOURCES = Object.freeze(["food", "materials", "ore", "goods", "credits", "power", "science"]);
  const INTERNATIONAL_TRADE_RESOURCES = Object.freeze(["food", "materials", "ore", "power"]);
  const INTERNATIONAL_TRADE_TARIFFS = Object.freeze([0, 5, 10, 15, 20]);
  const STOCKPILE_LIMIT = 500;
  const PASSENGER_ROUTE_COST = Object.freeze({ materials: 30, credits: 45 });
  const PASSENGER_ROUTE_LIMIT = 30;
  const PASSENGER_ROUTE_UPKEEP = Object.freeze({ standard: 2, logistics: 1 });
  const GARRISON_RECRUIT_COST = Object.freeze({ materials: 12, ore: 6, credits: 20 });
  const MILITARY_UPKEEP_PER_UNIT = 1;
  const GARRISON_MANPOWER_PER_UNIT = 10;
  const MAX_FORTIFICATION_LEVEL = 3;
  // Permanent island wind and solar installations contribute power each turn.
  const RENEWABLE_POWER_OUTPUT = Object.freeze({ wind: 2, solar: 2 });
  const BUILDINGS = {
    farm: { name: "Farm", cost: { materials: 24, credits: 36 }, production: { food: 12 } },
    mine: { name: "Mine", cost: { materials: 32, credits: 52 }, production: { ore: 10 } },
    workshop: { name: "Workshop", cost: { materials: 30, credits: 48 }, production: { materials: 9 } },
    factory: { name: "Factory", cost: { materials: 48, credits: 86 }, production: { goods: 10 }, inputs: { materials: 5, ore: 3, power: 2 } },
    transport: { name: "Transport Hub", cost: { materials: 38, credits: 62 }, production: { logistics: 1 } },
    market: { name: "Market", cost: { materials: 28, credits: 52 }, production: { credits: 10 } },
    academy: { name: "Academy", cost: { materials: 36, credits: 68 }, production: { science: 5 } },
    power: { name: "Power Grid", cost: { materials: 42, credits: 74 }, production: { power: 4 } },
    housing: { name: "Housing", cost: { materials: 32, credits: 44 }, production: { capacity: 50 } }
  };
  const TECHNOLOGIES = {
    agriculture: { name: "Advanced Agriculture", cost: 28, effect: "farm", factor: 1.5 },
    industry: { name: "Industrial Methods", cost: 34, effect: "workshop", factor: 1.5, requires: ["agriculture"] },
    manufacturing: { name: "Precision Manufacturing", cost: 55, effect: "factory", factor: 1.5, requires: ["industry", "energy"] },
    commerce: { name: "Trade Networks", cost: 40, effect: "market", factor: 1.5 },
    governance: { name: "Civic Governance", cost: 38, effect: "stability", factor: 1 },
    energy: { name: "Energy Systems", cost: 48, effect: "power", factor: 1.5, requires: ["industry"] },
    medicine: { name: "Public Health", cost: 44, effect: "growth", factor: 1, requires: ["agriculture", "governance"] },
    extraction: { name: "Advanced Extraction", cost: 42, effect: "mine", factor: 1.5, requires: ["industry"] },
    logistics: { name: "Integrated Logistics", cost: 46, effect: "transport", factor: 1.5, requires: ["commerce"] },
    urbanism: { name: "Sustainable Urbanism", cost: 50, effect: "housing", factor: 1.5, requires: ["medicine", "logistics"] }
  };
  const CAMPAIGNS = {
    founding: {
      name: "A New Horizon",
      description: "Build a stable, self-sufficient nation and earn the trust of your neighbors.",
      phases: ["Foundations", "National development", "Regional leadership"],
      objectives: [
        { id: "feed-the-people", phase: 0, text: "Reach 180 food", resource: "food", target: 180 },
        { id: "build-the-future", phase: 0, text: "Build 3 infrastructure levels", buildings: 3, target: 3 },
        { id: "earn-trust", phase: 1, text: "Reach 30 relations with any rival", relations: 30, target: 30 },
        { id: "research-age", phase: 1, text: "Research 2 technologies", technologies: 2, target: 2 },
        { id: "lead-industry", phase: 2, text: "Operate 2 factories", building: "factory", target: 2 },
        { id: "regional-trade", phase: 2, text: "Trade 40 units with the world market", progress: "tradeVolume", target: 40 }
      ]
    },
    longwinter: {
      name: "The Long Winter",
      description: "Protect your citizens through a lean season while keeping the nation stable.",
      phases: ["Survival", "Recovery", "Resilience"],
      objectives: [
        { id: "winter-survivor", phase: 0, text: "Reach turn 8", turn: 8, target: 8 },
        { id: "warm-granaries", phase: 0, text: "Hold 100 food", resource: "food", target: 100 },
        { id: "steady-hands", phase: 1, text: "Reach 75% stability", stability: 75, target: 75 },
        { id: "keep-growing", phase: 1, text: "Reach 110 population", population: 110, target: 110 },
        { id: "weather-crises", phase: 2, text: "Survive 2 world crises", progress: "crisesSurvived", target: 2 },
        { id: "winter-power", phase: 2, text: "Build 2 power grids", building: "power", target: 2 }
      ]
    },
    council: {
      name: "A Seat at the Council",
      description: "Earn an alliance and establish your nation as the region's diplomatic center.",
      phases: ["Build trust", "Forge agreements", "Lead the council"],
      objectives: [
        { id: "trusted-voice", phase: 0, text: "Reach 50 relations with a rival", relations: 50, target: 50 },
        { id: "shared-future", phase: 0, text: "Sign an alliance", treaty: "alliance", target: 1 },
        { id: "regional-prosperity", phase: 1, text: "Build 3 infrastructure levels", buildings: 3, target: 3 },
        { id: "council-research", phase: 1, text: "Research 2 technologies", technologies: 2, target: 2 },
        { id: "lasting-agreements", phase: 2, text: "Sign 3 regional agreements", progress: "agreementsSigned", target: 3 },
        { id: "mediate-crisis", phase: 2, text: "Resolve a diplomatic dispute peacefully", progress: "peacefulDisputes", target: 1 }
      ]
    }
  };
  const WORLD_EVENT_CATALOG = {
    energy_crisis: { title: "International energy crisis", description: "A fuel shortage strains power grids. Factories lose access to energy and world power prices rise.", duration: 3, crisis: true, choices: [{ id: "ration", label: "Ration national power", detail: "Protect the treasury; factories may pause while reserves recover." }, { id: "import", label: "Import emergency power", detail: "Buy 10 power from finite world stock for 25 credits." }] },
    food_shortage: { title: "Regional food shortage", description: "A poor harvest across the region tightens food supply and increases market prices.", duration: 2, crisis: true, choices: [{ id: "buy_grain", label: "Buy 20 grain", detail: "Pay 30 credits and use 20 units of available market food." }, { id: "ration", label: "Start rationing", detail: "Reduce food demand for the next two turns; stability may suffer." }] },
    industrial_revolution: { title: "Industrial revolution", description: "New production methods spread through the region, temporarily lifting factory output.", duration: 3 },
    tech_breakthrough: { title: "Technological breakthrough", description: "Researchers share a major discovery. Nations gain science in line with their research capacity.", duration: 0 },
    financial_crisis: { title: "Regional financial crisis", description: "Credit tightens and household confidence falls, reducing income and stability.", duration: 2, crisis: true },
    trade_disruption: { title: "Trade route disruption", description: "A key shipping corridor closes. Commodity supply falls until routes are secured.", duration: 2, choices: [{ id: "escort", label: "Fund convoy escorts", detail: "Pay 18 credits to reduce the supply shock." }, { id: "wait", label: "Wait for routes to reopen", detail: "Keep funds, accepting higher prices and weaker supply." }] },
    natural_disaster: { title: "Natural disaster", description: "Severe weather damages stores and infrastructure in one nation.", duration: 0, crisis: true },
    political_instability: { title: "Political instability", description: "Public confidence falls as institutions struggle to respond to regional pressures.", duration: 1, crisis: true },
    diplomatic_dispute: { title: "Diplomatic dispute", description: "A public disagreement strains relations with a neighboring nation.", duration: 0, choices: [{ id: "envoys", label: "Send conciliatory envoys", detail: "Spend 20 credits to restore relations." }, { id: "stand_firm", label: "Stand firm", detail: "Keep the treasury; relations worsen." }] },
    international_conflict: { title: "International conflict", description: "A border incident raises tensions between two rival powers and shifts regional trade.", duration: 2 },
    resource_discovery: { title: "Resource discovery", description: "Surveyors locate a new deposit and bring a limited ore shipment to market.", duration: 0 },
    infrastructure_opportunity: { title: "Infrastructure opportunity", description: "A regional consortium offers matching support for a transport link.", duration: 0, choices: [{ id: "cofund", label: "Build the transport link", detail: "Invest 20 materials and 30 credits to build one Transport Hub." }, { id: "decline", label: "Decline the offer", detail: "Preserve resources for another priority." }] }
  };
  const RIVAL_TEMPLATES = [
    { id: "aurelia", name: "Aurelia", population: 115, traits: ["commerce", "diplomacy"], personality: "Merchant Republic", economicPriority: "commerce", politicalPriority: "diplomacy", militaryPriority: "defense", riskTolerance: 0.35, longTermObjective: "Control regional trade", buildings: { market: 2 }, resources: { credits: 210, goods: 18 } },
    { id: "northreach", name: "Northreach", population: 92, traits: ["industry", "security"], personality: "Forge Directorate", economicPriority: "industry", politicalPriority: "cautious", militaryPriority: "energy defense", riskTolerance: 0.55, longTermObjective: "Build a self-reliant industrial base", buildings: { workshop: 2, mine: 2 }, resources: { materials: 120, ore: 80, power: 18 } },
    { id: "meridian", name: "Meridian", population: 104, traits: ["research", "agriculture"], personality: "Scholastic League", economicPriority: "research", politicalPriority: "cooperation", militaryPriority: "defense", riskTolerance: 0.3, longTermObjective: "Lead the region in technology", buildings: { academy: 2, farm: 2 }, resources: { science: 28, food: 160 } },
    { id: "solenne", name: "Solenne", population: 128, traits: ["agriculture", "diplomacy"], personality: "Granary Federation", economicPriority: "agriculture", politicalPriority: "diplomacy", militaryPriority: "defense", riskTolerance: 0.25, longTermObjective: "Secure regional food abundance", buildings: { farm: 4, transport: 1 }, resources: { food: 260, materials: 90 } },
    { id: "ironmarch", name: "Ironmarch", population: 110, traits: ["military", "industry", "security"], personality: "Shield Compact", economicPriority: "defense", politicalPriority: "hardline", militaryPriority: "readiness", riskTolerance: 0.75, longTermObjective: "Maintain the strongest defensive force", buildings: { workshop: 2, power: 2, factory: 1 }, resources: { materials: 120, ore: 80, power: 38, credits: 180 } },
    { id: "duneward", name: "Duneward", population: 98, traits: ["expansionist", "commerce"], personality: "Frontier Dominion", economicPriority: "extraction", politicalPriority: "opportunistic", militaryPriority: "expansion", riskTolerance: 0.8, longTermObjective: "Expand mineral output and influence", buildings: { mine: 3, farm: 1 }, resources: { ore: 150, materials: 90 } }
  ];

  const NATION_NAME_ROOTS = ["Avar", "Bel", "Cyr", "Dara", "Elar", "Faron", "Galen", "Ily", "Kara", "Lumen", "Mira", "Noren", "Orin", "Pella", "Quorin", "Riven"];
  const NATION_NAME_ENDINGS = ["a", "ara", "en", "eth", "ia", "ion", "is", "or", "os", "um", "une", "yr"];
  const NATION_GOVERNMENTS = {
    commerce: ["Merchant Council", "Free Port League", "Trade Republic"],
    industry: ["Industrial Directorate", "Forge Assembly", "Guild Federation"],
    research: ["Scholastic League", "Scientific Senate", "Academy Commonwealth"],
    agriculture: ["Granary Federation", "Rural Assembly", "Harvest Republic"],
    defense: ["Shield Compact", "Defense Council", "Frontier Guard"],
    extraction: ["Frontier Dominion", "Resource Compact", "Prospector League"]
  };
  const NATION_OBJECTIVES = {
    commerce: ["Become the region's leading trade power", "Secure prosperous and reliable markets", "Control the most valuable sea lanes"],
    industry: ["Build a resilient industrial base", "Lead regional manufacturing", "Secure dependable materials and power"],
    research: ["Become the region's leading research power", "Advance science through public institutions", "Build a knowledge-driven economy"],
    agriculture: ["Guarantee abundant and secure food supplies", "Become the region's agricultural heartland", "Develop prosperous rural communities"],
    defense: ["Maintain a credible defensive force", "Protect national sovereignty and borders", "Build the region's strongest fortifications"],
    extraction: ["Secure strategic mineral reserves", "Lead regional resource production", "Expand influence through resource trade"]
  };

  function nationIdentityHash(seed, id, salt = 0) {
    const value = String(seed >>> 0) + ":" + String(id) + ":" + String(salt);
    let hash = 2166136261;
    for (let index = 0; index < value.length; index++) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash >>> 0;
  }

  function generateNationProfiles(seed, templates = RIVAL_TEMPLATES) {
    const normalizedSeed = Number.isInteger(seed) ? seed >>> 0 : 1;
    const usedNames = new Set();
    return templates.map((template, index) => {
      const hash = nationIdentityHash(normalizedSeed, template.id, index);
      let name = "";
      for (let salt = 0; salt < NATION_NAME_ROOTS.length * NATION_NAME_ENDINGS.length; salt++) {
        const candidateHash = nationIdentityHash(hash, template.id, salt);
        const candidate = NATION_NAME_ROOTS[candidateHash % NATION_NAME_ROOTS.length] +
          NATION_NAME_ENDINGS[Math.floor(candidateHash / NATION_NAME_ROOTS.length) % NATION_NAME_ENDINGS.length];
        if (!usedNames.has(candidate)) { name = candidate; break; }
      }
      if (!name) {
        const fallbackBase = String(template.name || "Nation");
        name = fallbackBase + "-" + String(index + 1);
        let suffix = 2;
        while (usedNames.has(name)) {
          name = fallbackBase + "-" + String(index + 1) + "-" + String(suffix++);
        }
      }
      usedNames.add(name);
      const priority = NATION_GOVERNMENTS[template.economicPriority] ? template.economicPriority : "commerce";
      const governments = NATION_GOVERNMENTS[priority];
      const objectives = NATION_OBJECTIVES[priority];
      return {
        id: template.id,
        name,
        government: governments[(hash >>> 8) % governments.length],
        objective: objectives[(hash >>> 16) % objectives.length],
        economicPriority: template.economicPriority
      };
    });
  }

  function createRival(template, index = 0, generatedIdentity = null) {
    const identity = generatedIdentity && generatedIdentity.id === template.id ? generatedIdentity : null;
    return {
      id: template.id, name: identity?.name || template.name, traits: template.traits.slice(), personality: identity?.government || template.personality,
      economicPriority: template.economicPriority, politicalPriority: template.politicalPriority,
      militaryPriority: template.militaryPriority, riskTolerance: template.riskTolerance,
      longTermObjective: identity?.objective || template.longTermObjective, plan: null, memory: [],
      population: template.population, stability: 70 + index * 3,
      resources: { food: 90 + index * 15, materials: 70 + index * 10, ore: 36 + index * 8, goods: 12, credits: 120, science: index * 6, power: 12, influence: 10, ...template.resources },
      buildings: { farm: 2, mine: 1, workshop: 1, factory: 0, transport: 0, market: 1, academy: 0, power: 0, housing: 0, ...template.buildings },
      technologies: [], relation: [15, 5, -5, 10, -5, 0][index] ?? 0, stance: "Cautious", activity: "Maintaining reserves", treaties: []
    };
  }

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function safeInt(value, fallback = 0, max = RESOURCE_LIMIT) {
    if (!Number.isFinite(value)) return fallback;
    return clamp(Math.floor(value), 0, max);
  }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function createStockpile() { return Object.fromEntries(SHIPPING_RESOURCES.map(resource => [resource, 0])); }
  function garrisonCapacity(territory) {
    return Math.max(0, Math.floor(Math.max(0, Number(territory?.population) || 0) / GARRISON_MANPOWER_PER_UNIT));
  }
  function fortificationCost(nextLevel) {
    if (!Number.isInteger(nextLevel) || nextLevel < 1 || nextLevel > MAX_FORTIFICATION_LEVEL) return null;
    return { materials: 25 * nextLevel, credits: 20 * nextLevel };
  }
  function territoryDefenseStrength(territory) {
    if (!territory) return 0;
    return Math.floor(Math.max(0, territory.population || 0) / 20) +
      Math.floor(Math.max(0, territory.development || 0) / 10) +
      Math.max(0, territory.harborLevel || 0) * 8 +
      Math.max(0, territory.garrison || 0) * 8 +
      Math.max(0, territory.fortificationLevel || 0) * 12;
  }
  function militaryEffects(state) {
    const owned = (state.world?.territories || []).filter(territory => territory.owner === "player");
    const units = owned.reduce((sum, territory) => sum + Math.max(0, territory.garrison || 0), 0);
    return {
      units,
      manpower: units * GARRISON_MANPOWER_PER_UNIT,
      upkeep: units * MILITARY_UPKEEP_PER_UNIT,
      fortifications: owned.reduce((sum, territory) => sum + Math.max(0, territory.fortificationLevel || 0), 0)
    };
  }
  const ARCHIPELAGO_TEMPLATES = [
    { id: "isle-aurelia", name: "Aurelian Reach", owner: "aurelia", biome: "Temperate" },
    { id: "isle-northreach", name: "Northreach", owner: "northreach", biome: "Highland" },
    { id: "isle-meridian", name: "Meridian Isles", owner: "meridian", biome: "Rainforest" },
    { id: "isle-solenne", name: "Solenne Fields", owner: "solenne", biome: "Grassland" },
    { id: "isle-ironmarch", name: "Ironmarch Bastion", owner: "ironmarch", biome: "Volcanic" },
    { id: "isle-duneward", name: "Duneward Frontier", owner: "duneward", biome: "Arid" },
    { id: "isle-verdant", name: "Verdant Atoll", owner: "unclaimed", biome: "Wetland" },
    { id: "isle-cinder", name: "Cinder Keys", owner: "unclaimed", biome: "Coastal" }
  ];
  const EXPANDED_TERRITORY_TEMPLATES = [
    { id: "isle-aurelia-outer", name: "Aurelian Outer Reach", owner: "aurelia", biome: "Grassland" },
    { id: "isle-northreach-outer", name: "Northreach Fjord", owner: "northreach", biome: "Boreal" },
    { id: "isle-meridian-outer", name: "Meridian Canopy", owner: "meridian", biome: "Rainforest" },
    { id: "isle-solenne-outer", name: "Solenne Granary", owner: "solenne", biome: "Grassland" },
    { id: "isle-ironmarch-outer", name: "Ironmarch Foundry Isle", owner: "ironmarch", biome: "Volcanic" },
    { id: "isle-duneward-outer", name: "Duneward Expanse", owner: "duneward", biome: "Arid" }
  ];
  function createTerritories(seed, worldSize = "standard") {
    let value = (seed >>> 0) || 1;
    const random = () => {
      value = (value + 0x6D2B79F5) >>> 0;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const rotation = random() * Math.PI * 2;
    const outer = ARCHIPELAGO_TEMPLATES.map((template, index) => {
      const angle = rotation + index * Math.PI / 4;
      const distance = 23.4 + (random() - 0.5) * 0.9;
      const owner = template.owner;
      return {
        id: template.id, name: template.name, owner,
        x: Number((Math.cos(angle) * distance).toFixed(2)),
        z: Number((Math.sin(angle) * distance).toFixed(2)),
        radius: Number((4.7 + random() * 0.75).toFixed(2)),
        population: owner === "unclaimed" ? 18 + Math.floor(random() * 18) : 55 + Math.floor(random() * 65),
        development: 12 + Math.floor(random() * 28),
        biome: template.biome, harborLevel: 0, stockpile: createStockpile(),
        garrison: owner === "unclaimed" ? 0 : owner === "ironmarch" ? 3 : 1,
        fortificationLevel: owner === "ironmarch" ? 1 : 0,
        phase: Math.min(Number((random() * Math.PI * 2).toFixed(4)), Math.PI * 2),
        claimedTurn: owner === "unclaimed" ? null : 1
      };
    });
    const satellites = worldSize === "expanded" ? EXPANDED_TERRITORY_TEMPLATES.map((template, index) => {
      const angle = rotation + Math.PI / 8 + index * Math.PI / 3;
      const distance = 41.2 + (random() - 0.5) * 1.2;
      return {
        id: template.id, name: template.name, owner: template.owner,
        x: Number((Math.cos(angle) * distance).toFixed(2)),
        z: Number((Math.sin(angle) * distance).toFixed(2)),
        radius: Number((4.25 + random() * 0.55).toFixed(2)),
        population: 38 + Math.floor(random() * 31),
        development: 10 + Math.floor(random() * 18),
        biome: template.biome, harborLevel: 0, stockpile: createStockpile(),
        garrison: template.owner === "ironmarch" ? 1 : 0,
        fortificationLevel: template.owner === "ironmarch" ? 1 : 0,
        phase: Math.min(Number((random() * Math.PI * 2).toFixed(4)), Math.PI * 2), claimedTurn: 1
      };
    }) : [];
    return [{
      id: "home", name: "New Horizon", owner: "player", x: 0, z: 0,
      radius: 15, population: 100, development: 35, biome: "Temperate", harborLevel: 1,
      stockpile: createStockpile(), garrison: 2, fortificationLevel: 0, phase: 0, claimedTurn: 1
    }, ...outer, ...satellites];
  }
  function settlementProfile(territory, rivals = {}) {
    if (!territory || territory.id === "home") return null;
    const development = Math.max(0, Math.min(100, Number.isFinite(territory.development) ? Math.floor(territory.development) : 0));
    const level = development >= 85 ? 4 : development >= 65 ? 3 : development >= 40 ? 2 : development >= 22 ? 1 : 0;
    const tier = ["Hamlet", "Village", "Town", "City", "Metropolis"][level];
    const ownerId = typeof territory.owner === "string" ? territory.owner : "unclaimed";
    const rival = rivals && typeof rivals === "object" ? rivals[ownerId] : null;
    const priority = rival?.economicPriority;
    const focusDistrict = priority === "commerce" ? "commercial"
      : priority === "industry" || priority === "extraction" ? "industrial"
      : priority === "agriculture" ? "agricultural"
      : priority === "research" ? "commercial" : "residential";
    const buildingCount = Math.max(2, Math.min(10, 2 + Math.floor(development / 12)));
    const residential = Math.max(1, Math.ceil(buildingCount * 0.55));
    const districtCounts = { residential, commercial: 0, industrial: 0, agricultural: 0 };
    districtCounts[focusDistrict] += Math.max(0, buildingCount - residential);
    return {
      territoryId: territory.id, ownerId, development, level, tier, buildingCount,
      focusDistrict, districtCounts,
      capital: !!rival && territory.id === "isle-" + ownerId
    };
  }

  function rivalFacilityTypesFor(rival) {
    const plans = { commerce: ["market", "farm"], industry: ["workshop", "mine"], research: ["academy", "farm"],
      agriculture: ["farm", "market"], extraction: ["mine", "workshop"], defense: ["power", "workshop"] };
    return (plans[rival?.economicPriority] || ["farm", "market"]).slice();
  }
  function rivalFacilityPosition(territory, slot, existing = [], seed = 1) {
    const seedOffset = ((seed >>> 0) % 997) / 997 * Math.PI * 2;
    for (let attempt = 0; attempt < 16; attempt++) {
      const index = slot + attempt * 3, angle = (territory.phase || 0) + seedOffset + .73 + index * 2.399963229728653;
      const ring = territory.radius * (.62 + Math.min(.14, index * .035));
      const point = { x: Number((territory.x + Math.cos(angle) * ring).toFixed(2)), z: Number((territory.z + Math.sin(angle) * ring).toFixed(2)) };
      if (validRemoteCitizenPoint(point, territory) && !existing.some(item => Math.hypot(point.x - item.x, point.z - item.z) < 1.45)) return point;
    }
    return { x: Number((territory.x + territory.radius * .62).toFixed(2)), z: Number(territory.z.toFixed(2)) };
  }
  function createRivalFacilities(seed, territories = [], rivals = {}, resourceNodes = []) {
    return (territories || []).filter(territory => territory && Object.hasOwn(rivals || {}, territory.owner)).flatMap(territory => {
      const rival = rivals[territory.owner], obstacles = (resourceNodes || []).filter(node => node.territoryId === territory.id), placed = [];
      return rivalFacilityTypesFor(rival).map((type, slot) => {
        const point = rivalFacilityPosition(territory, slot, [...obstacles, ...placed], seed);
        placed.push(point);
        return { id: "rival-facility-" + rival.id + "-" + territory.id + "-" + (slot + 1), ownerId: rival.id,
          territoryId: territory.id, type, x: point.x, z: point.z, level: 1, operational: true,
          priority: slot === 0 ? 2 : 1, ledger: createFacilityLedger() };
      });
    });
  }
  function remoteCitizenSpawnLocation(territory,index){const angle=(territory.phase||0)+index*2.399963229728653,radius=territory.radius*(.2+(index%3)*.12);return{x:Number((territory.x+Math.cos(angle)*radius).toFixed(3)),z:Number((territory.z+Math.sin(angle)*radius).toFixed(3))};}
  function validRemoteCitizenPoint(point,territory){if(!point||typeof point!=="object"||!Number.isFinite(point.x)||!Number.isFinite(point.z)||Math.abs(point.x)>48||Math.abs(point.z)>48)return false;return territory?.id==="home"?validCitizenPoint(point):!!territory&&Math.hypot(point.x-territory.x,point.z-territory.z)<=territory.radius*.82;}
  function createRemoteCitizens(seed,territories=[]){const roles=["farmer","builder","engineer","merchant","researcher","medic","courier","artisan"];return territories.filter(t=>t&&t.id!=="home").flatMap((territory,ti)=>{const count=Math.min(4,Math.ceil(Math.max(0,Number(territory.population)||0)/35));return Array.from({length:count},(_,index)=>{const hash=((seed>>>0)+Math.imul(ti+1,2654435761)+Math.imul(index+1,2246822519))>>>0;return{id:territory.id+"-resident-"+(index+1),name:territory.name+" Resident "+(index+1),role:roles[(ti+index)%roles.length],territoryId:territory.id,location:remoteCitizenSpawnLocation(territory,index),destination:null,activity:"walking",goal:"support the local community",employment:null,mood:62+(hash%30),needs:{food:70+(hash%20),energy:65+((hash>>>5)%25),safety:70+((hash>>>10)%25),belonging:60+((hash>>>15)%35)},memory:[{turn:1,text:"Settled into life on "+territory.name+"."}]};});});}
  function normalizeRemoteCitizens(state){const territories=state.world.territories||[];if(state.world.remoteCitizens===undefined)state.world.remoteCitizens=createRemoteCitizens(state.seed,territories);if(!Array.isArray(state.world.remoteCitizens)||state.world.remoteCitizens.length>64)throw new Error("Remote resident data is invalid.");const byId=new Map(territories.map(t=>[t.id,t])),ids=new Set();for(const[index,citizen]of state.world.remoteCitizens.entries()){if(!citizen||typeof citizen!=="object"||Array.isArray(citizen))throw new Error("Remote resident data is invalid.");const territory=byId.get(citizen.territoryId);if(!territory||typeof citizen.id!=="string"||!/^[a-z0-9-]{1,64}$/.test(citizen.id)||ids.has(citizen.id)||!validRemoteCitizenPoint(citizen.location,territory)||(citizen.destination!==null&&citizen.destination!==undefined&&!validRemoteCitizenPoint(citizen.destination,territory)))throw new Error("Remote resident navigation data is invalid.");ids.add(citizen.id);citizen.name=typeof citizen.name==="string"&&citizen.name.trim()?citizen.name.slice(0,48):territory.name+" Resident "+(index+1);citizen.role=CITIZEN_ROLES.includes(citizen.role)?citizen.role:CITIZEN_ROLES[index%CITIZEN_ROLES.length];citizen.location={x:Number(citizen.location.x.toFixed(3)),z:Number(citizen.location.z.toFixed(3))};citizen.destination=citizen.destination?{x:Number(citizen.destination.x.toFixed(2)),z:Number(citizen.destination.z.toFixed(2))}:null;citizen.activity=typeof citizen.activity==="string"?citizen.activity.slice(0,64):"walking";citizen.goal=typeof citizen.goal==="string"?citizen.goal.slice(0,64):"support the local community";if(citizen.employment===undefined)citizen.employment=null;citizen.mood=safeInt(citizen.mood,65,100);citizen.needs=citizen.needs&&typeof citizen.needs==="object"?citizen.needs:{};for(const key of ["food","energy","safety","belonging"])citizen.needs[key]=safeInt(citizen.needs[key],65,100);citizen.memory=(Array.isArray(citizen.memory)?citizen.memory:[]).filter(m=>m&&Number.isInteger(m.turn)&&m.turn>=1&&m.turn<=state.turn&&typeof m.text==="string").slice(-8).map(m=>({turn:m.turn,text:m.text.slice(0,120)}));}}
  function createResourceDeposits(seed, territories = []) {
    let value = (seed >>> 0) || 1;
    const random = () => {
      value = (value + 0x6D2B79F5) >>> 0;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const home = Array.from({ length: 8 }, (_, index) => {
      const angle = random() * Math.PI * 2;
      const radius = 4.5 + random() * 7.2;
      const resource = RESOURCE_SITE_TYPES[Math.floor(random() * RESOURCE_SITE_TYPES.length)];
      return {
        id: "deposit-" + (index + 1), territoryId: "home",
        resource, quantity: 80 + Math.floor(random() * 121),
        x: Number((Math.cos(angle) * radius).toFixed(2)),
        z: Number((Math.sin(angle) * radius).toFixed(2)),
        operational: false, depleted: false, operatedSinceTurn: null
      };
    });
    const outer = (territories || []).filter(territory => territory && territory.id !== "home").map(territory => {
      const angle = random() * Math.PI * 2;
      const radius = territory.radius * (0.22 + random() * 0.25);
      const resource = RESOURCE_SITE_TYPES[Math.floor(random() * RESOURCE_SITE_TYPES.length)];
      return {
        id: "deposit-" + territory.id, territoryId: territory.id, resource,
        quantity: 100 + Math.floor(random() * 151),
        x: Number((territory.x + Math.cos(angle) * radius).toFixed(2)),
        z: Number((territory.z + Math.sin(angle) * radius).toFixed(2)),
        operational: false, depleted: false, operatedSinceTurn: null
      };
    });
    return home.concat(outer);
  }
  function creatorIdFor(name) { return String(name || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " "); }
  function normalizeCreatorRecords(state, preserveCommissions = false) {
    const seen = new Set();
    state.creations = (Array.isArray(state.creations) ? state.creations : []).filter(creation => creation && typeof creation === "object" && typeof creation.title === "string").slice(0, 500);
    state.creations.forEach((creation, index) => {
      creation.creator = typeof creation.creator === "string" ? creation.creator.slice(0, 48) : "Unknown creator";
      creation.creatorId = creatorIdFor(creation.creator);
      creation.title = creation.title.slice(0, 64);
      creation.description = typeof creation.description === "string" ? creation.description.slice(0, 500) : "";
      creation.category = typeof creation.category === "string" ? creation.category.slice(0, 32) : "Design";
      if (!Number.isInteger(creation.createdTurn) || creation.createdTurn < 1 || creation.createdTurn > state.turn) creation.createdTurn = state.turn;
      if (typeof creation.id !== "string" || !creation.id || creation.id.length > 96 || seen.has(creation.id)) creation.id = "migrated-creation-" + state.turn + "-" + index;
      while (seen.has(creation.id)) creation.id += "-" + index;
      seen.add(creation.id);
      creation.archived = !CREATOR_EFFECTS[creation.category];
      if (!preserveCommissions || typeof creation.commissioned !== "boolean") creation.commissioned = false;
      if (!creation.commissioned || !Number.isInteger(creation.commissionedTurn)) creation.commissionedTurn = null;
    });
  }
  function migrateCreatorEconomy(state) {
    const byId = new Map(state.creations.map(creation => [creation.id, creation]));
    state.creatorEconomy = { nextAdoptionId: 1, publications: state.creations.map(creation => ({ id: creation.id, creatorId: creation.creatorId, creator: creation.creator, title: creation.title, category: creation.category, turn: creation.createdTurn })),
      commissions: state.creations.filter(creation => creation.commissioned).map(creation => ({ designId: creation.id, creatorId: creation.creatorId, turn: creation.commissionedTurn })),
      adoptions: [], totalRoyalties: 0, royaltyTurn: state.turn, lastTurnRoyalties: 0 };
    for (const commission of state.creatorEconomy.commissions) if (!byId.has(commission.designId)) throw new Error("Creator migration is invalid.");
  }

  const CITIZEN_ROLES = ["farmer", "builder", "engineer", "merchant", "researcher", "medic", "courier", "artisan"];
  const CITIZEN_NAMES = ["Ari", "Mira", "Soren", "Nia", "Tarin", "Lena", "Oren", "Zara", "Kian", "Elia", "Ravi", "Noor", "Dara", "Ilan", "Sana", "Theo", "Amira", "Eren", "Milo", "Aya", "Ronan", "Iris", "Juno", "Kai"];
  function citizenSpawnLocation(index) {
    const angle = index * 2.399963229728653;
    // Keep the initial crowd outside the capital and the default building cluster.
    const radius = 8.4 + (index % 4) * 0.32;
    return { x: Number((Math.cos(angle) * radius).toFixed(3)), z: Number((Math.sin(angle) * radius).toFixed(3)) };
  }
  function validCitizenPoint(point) {
    return !!point && typeof point === "object" && Number.isFinite(point.x) && Number.isFinite(point.z) &&
      Math.abs(point.x) <= 11.5 && Math.abs(point.z) <= 11.5 && Math.hypot(point.x, point.z) <= 11.5;
  }
  function citizenHomeObstacles(state) {
    const obstacles = [{ x: 0, z: 0, radius: 1.3 }];
    let index = 0;
    for (const [type, countValue] of Object.entries(state.buildings || {})) {
      const count = Math.min(18, Math.max(0, Number(countValue) || 0));
      const savedItems = (state.world?.placedBuildings || []).filter(item => item.type === type);
      for (let localIndex = 0; localIndex < count; localIndex++) {
        const saved = savedItems[localIndex], angle = index * 2.399963, ring = 2.7 + Math.floor(index / 9) * 1.7;
        const territoryId = saved?.territoryId || "home";
        const x = Number.isFinite(saved?.x) ? saved.x : Math.cos(angle) * ring;
        const z = Number.isFinite(saved?.z) ? saved.z : Math.sin(angle) * ring;
        if (territoryId === "home") obstacles.push({ x, z, radius: type === "farm" ? 0.92 : type === "factory" ? 0.84 : 0.72 });
        index++;
      }
    }
    const home = (state.world?.territories || []).find(item => item.id === "home");
    if (home?.garrison > 0) obstacles.push({ x: -home.radius * 0.13, z: home.radius * 0.12, radius: 0.52 });
    if (home?.fortificationLevel > 0) {
      const count = Math.min(6, home.fortificationLevel * 2), radius = home.radius * 0.52;
      for (let i = 0; i < count; i++) {
        const angle = (home.phase || 0) + i * Math.PI * 2 / count;
        obstacles.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, radius: 0.3 });
      }
    }
    return obstacles;
  }
  function safeCitizenSpawnLocation(index, obstacles) {
    for (let attempt = 0; attempt < 96; attempt++) {
      const candidateIndex = index + attempt * 17;
      const angle = candidateIndex * 2.399963229728653;
      const radius = 8.4 + (candidateIndex % 4) * 0.32;
      const point = { x: Number((Math.cos(angle) * radius).toFixed(3)), z: Number((Math.sin(angle) * radius).toFixed(3)) };
      if (validCitizenPoint(point) && !obstacles.some(item => Math.hypot(point.x - item.x, point.z - item.z) < item.radius + 0.18)) return point;
    }
    return citizenSpawnLocation(index);
  }
  function repairCitizenLocations(state) {
    const obstacles = citizenHomeObstacles(state);
    const blocked = point => !!point && obstacles.some(item => Math.hypot(point.x - item.x, point.z - item.z) < item.radius + 0.18);
    (state.citizens || []).forEach((citizen, index) => {
      if ((citizen.territoryId || "home") !== "home") return;
      if (blocked(citizen.location)) citizen.location = safeCitizenSpawnLocation(index, obstacles);
      if (blocked(citizen.destination)) {
        citizen.destination = null;
        if (citizen.activity === "walking to waypoint") {
          citizen.activity = "working";
          citizen.goal = "support community";
        }
      }
    });
  }
  function createCitizens(population, seed) {
    const count = clamp(Math.ceil(population / 5), 12, 48);
    const citizens = Array.from({ length: count }, (_, i) => ({
      id: "citizen-" + (i + 1), name: CITIZEN_NAMES[(i + (seed % CITIZEN_NAMES.length)) % CITIZEN_NAMES.length] + " " + (i + 1),
      role: CITIZEN_ROLES[i % CITIZEN_ROLES.length], territoryId: "home", home: "residential-" + (i % 3 + 1),
      workplace: "district-" + (i % 4 + 1), employment: null, location: citizenSpawnLocation(i), destination: null,
      needs: { food: 70 + (i * 7) % 25, energy: 65 + (i * 11) % 30, safety: 72 + (i * 5) % 24, belonging: 60 + (i * 13) % 35 },
      mood: 65 + (i * 3) % 25, goal: ["improve home", "master profession", "support community", "save resources"][i % 4],
      memory: [{ turn: 1, text: "Joined the new civilization." }], activity: "working", age: 18 + (i * 7) % 48,
      relationships: []
    }));
    citizens.forEach((citizen, i) => {
      for (const offset of [-1, 1, 3]) {
        const friend = citizens[(i + offset + count) % count];
        if (friend.id !== citizen.id && !citizen.relationships.some(r => r.citizenId === friend.id)) {
          citizen.relationships.push({ citizenId: friend.id, affinity: 42 + ((i * 13 + offset * 7) % 24) });
        }
      }
    });
    return citizens;
  }
  function normalizeCitizens(state) {
    if (!Array.isArray(state.citizens)) state.citizens = createCitizens(state.nation.population, state.seed);
    state.citizens = state.citizens.slice(0, 48);
    const ids = new Set();
    state.citizens = state.citizens.filter((c, i) => {
      if (!c || typeof c !== "object") return false;
      if (typeof c.id !== "string" || !/^citizen-[1-9][0-9]*$/.test(c.id) || ids.has(c.id)) c.id = "citizen-" + (i + 1);
      ids.add(c.id);
      c.name = typeof c.name === "string" ? c.name.slice(0, 48) : "Citizen " + (i + 1);
      c.role = CITIZEN_ROLES.includes(c.role) ? c.role : CITIZEN_ROLES[i % CITIZEN_ROLES.length];
      c.home = typeof c.home === "string" ? c.home.slice(0, 40) : "residential-1";
      c.workplace = typeof c.workplace === "string" ? c.workplace.slice(0, 40) : "district-1";
      if (c.employment === undefined) c.employment = null;
      c.territoryId = typeof c.territoryId === "string" ? c.territoryId : "home";
      const territory = (state.world?.territories || []).find(item => item.id === c.territoryId);
      const validPoint = point => c.territoryId === "home" ? validCitizenPoint(point) : validRemoteCitizenPoint(point, territory);
      if (!validPoint(c.location)) c.location = territory && c.territoryId !== "home" ? remoteCitizenSpawnLocation(territory, i) : citizenSpawnLocation(i);
      else c.location = { x: Number(c.location.x.toFixed(3)), z: Number(c.location.z.toFixed(3)) };
      if (c.destination === null || c.destination === undefined || !validPoint(c.destination)) c.destination = null;
      else {
        c.destination = { x: Number(c.destination.x.toFixed(2)), z: Number(c.destination.z.toFixed(2)) };
        if (Math.hypot(c.destination.x - c.location.x, c.destination.z - c.location.z) < 0.25) c.destination = null;
      }
      c.needs = c.needs && typeof c.needs === "object" ? c.needs : {};
      for (const key of ["food", "energy", "safety", "belonging"]) c.needs[key] = safeInt(c.needs[key], 70, 100);
      c.mood = safeInt(c.mood, 65, 100);
      c.goal = typeof c.goal === "string" ? c.goal.slice(0, 80) : "support community";
      c.activity = typeof c.activity === "string" ? c.activity.slice(0, 48) : "working";
      c.age = safeInt(c.age, 25, 120);
      c.relationships = (Array.isArray(c.relationships) ? c.relationships : []).filter(r => r && typeof r.citizenId === "string" && /^citizen-[1-9][0-9]*$/.test(r.citizenId) && r.citizenId !== c.id).slice(0, 8).map(r => ({ citizenId: r.citizenId, affinity: safeInt(r.affinity, 50, 100) }));
      c.memory = (Array.isArray(c.memory) ? c.memory : []).filter(m => m && Number.isInteger(m.turn) && m.turn >= 1 && m.turn <= state.turn && typeof m.text === "string").slice(-8).map(m => ({ turn: m.turn, text: m.text.slice(0, 120) }));
      return true;
    });
  }
  function assignCitizenDestination(state, citizenId, point) {
    if (!state || state.status !== "playing") throw new Error("Citizen orders are unavailable after a campaign ends.");
    const citizen = (state.citizens || []).find(item => item.id === citizenId);
    if (!citizen) throw new Error("That citizen could not be found.");
    const territory = (state.world?.territories || []).find(item => item.id === (citizen.territoryId || "home"));
    if (!territory || territory.owner !== "player") throw new Error("Only residents on player-controlled islands can receive exploration orders.");
    if (citizenInTransit(state, citizen.id)) throw new Error(citizen.name + " is aboard a passenger ferry.");
    if (citizen.employment) throw new Error(citizen.name + " is assigned to a workplace; unassign them before issuing an exploration order.");
    if (citizen.destination) throw new Error(citizen.name + " is already travelling to a waypoint.");
    if (!validRemoteCitizenPoint(point, territory)) throw new Error(territory.id === "home" ? "Choose a destination on safe home-island terrain." : "Choose a destination inside " + territory.name + ".");
    const destination = { x: Number(point.x.toFixed(2)), z: Number(point.z.toFixed(2)) };
    if (Math.hypot(destination.x - citizen.location.x, destination.z - citizen.location.z) < 0.75) throw new Error("Choose a destination farther away.");
    citizen.destination = destination;
    citizen.activity = "walking to waypoint";
    citizen.goal = territory.id === "home" ? "explore the home island" : "explore " + territory.name;
    citizen.memory.push({ turn: state.turn, text: territory.id === "home" ? "Set out to explore a new location on the home island." : "Set out to explore a new location on " + territory.name + "." });
    citizen.memory = citizen.memory.slice(-8);
    addEvent(state, citizen.name + (territory.id === "home" ? " set out to explore the home island." : " set out to explore " + territory.name + "."), "world");
    return citizen;
  }
  function completeCitizenJourney(state, citizenId, point) {
    const citizen = (state?.citizens || []).find(item => item.id === citizenId);
    if (!citizen || !citizen.destination) throw new Error("That citizen has no active exploration waypoint.");
    const territory = (state.world?.territories || []).find(item => item.id === (citizen.territoryId || "home"));
    if (!territory || territory.owner !== "player" || !validRemoteCitizenPoint(point, territory) || Math.hypot(point.x - citizen.destination.x, point.z - citizen.destination.z) > 0.3) {
      throw new Error("The arrival point does not match the saved island waypoint.");
    }
    citizen.location = { ...citizen.destination };
    citizen.destination = null;
    if (citizen.employment) {
      const workplace = BUILDINGS[citizen.employment.facilityType]?.name || "facility";
      citizen.activity = "working at " + workplace;
      citizen.goal = "contribute to " + workplace;
      citizen.memory.push({ turn: state.turn, text: "Arrived at the " + workplace.toLowerCase() + " workplace." });
    } else {
      citizen.activity = territory.id === "home" ? "exploring the home island" : "exploring " + territory.name;
      citizen.goal = "record a discovery";
      citizen.memory.push({ turn: state.turn, text: territory.id === "home" ? "Reached a new location and explored the home island." : "Reached a new location and explored " + territory.name + "." });
    }
    citizen.memory = citizen.memory.slice(-8);
    addEvent(state, citizen.name + (territory.id === "home" ? " reached a new location on the home island." : " reached a new location on " + territory.name + "."), "world");
    return citizen;
  }

  function assignRemoteCitizenDestination(state,citizenId,point){if(!state||state.status!=="playing")throw new Error("Citizen orders are unavailable after a campaign ends.");const citizen=(state.world?.remoteCitizens||[]).find(item=>item.id===citizenId);if(!citizen)throw new Error("That island resident could not be found.");const territory=(state.world?.territories||[]).find(item=>item.id===citizen.territoryId);if(!territory||territory.owner!=="player")throw new Error("Only residents on player-controlled islands can receive exploration orders.");if(citizenInTransit(state,citizen.id))throw new Error(citizen.name+" is aboard a passenger ferry.");if(citizen.employment)throw new Error(citizen.name+" is assigned to a workplace; unassign them before issuing an exploration order.");if(citizen.destination)throw new Error(citizen.name+" is already travelling to a waypoint.");if(!validRemoteCitizenPoint(point,territory))throw new Error("Choose a destination inside "+territory.name+".");const destination={x:Number(point.x.toFixed(2)),z:Number(point.z.toFixed(2))};if(Math.hypot(destination.x-citizen.location.x,destination.z-citizen.location.z)<.75)throw new Error("Choose a destination farther away.");citizen.destination=destination;citizen.activity="walking to waypoint";citizen.goal="explore "+territory.name;citizen.memory.push({turn:state.turn,text:"Set out to explore a new location on "+territory.name+"."});citizen.memory=citizen.memory.slice(-8);addEvent(state,citizen.name+" set out to explore "+territory.name+".","world");return citizen;}
  function completeRemoteCitizenJourney(state,citizenId,point){const citizen=(state?.world?.remoteCitizens||[]).find(item=>item.id===citizenId);if(!citizen||!citizen.destination)throw new Error("That island resident has no active exploration waypoint.");const territory=(state.world?.territories||[]).find(item=>item.id===citizen.territoryId);if(!territory||territory.owner!=="player")throw new Error("That island is no longer under your control.");if(!validRemoteCitizenPoint(point,territory)||Math.hypot(point.x-citizen.destination.x,point.z-citizen.destination.z)>.3)throw new Error("The arrival point does not match the saved island waypoint.");citizen.location={...citizen.destination};citizen.destination=null;if(citizen.employment){const workplace=BUILDINGS[citizen.employment.facilityType]?.name||"facility";citizen.activity="working at "+workplace;citizen.goal="contribute to "+workplace;citizen.memory.push({turn:state.turn,text:"Arrived at the "+workplace.toLowerCase()+" workplace."});}else{citizen.activity="exploring "+territory.name;citizen.goal="record a discovery";citizen.memory.push({turn:state.turn,text:"Reached a new location and explored "+territory.name+"."});}citizen.memory=citizen.memory.slice(-8);addEvent(state,citizen.name+" reached a new location on "+territory.name+".","world");return citizen;}

  function updateCitizenRelationships(state) {
    const citizens = state.citizens || [];
    const byId = new Map(citizens.map(c => [c.id, c]));
    if (state.turn % 3 !== 0) return;
    for (const citizen of citizens) {
      for (const bond of citizen.relationships || []) {
        const other = byId.get(bond.citizenId);
        if (!other || citizen.id > other.id) continue;
        const compatibility = Math.round((citizen.mood + other.mood) / 2);
        const sameHome = citizen.home === other.home;
        const sameWork = citizen.workplace === other.workplace;
        const change = (sameHome ? 2 : 0) + (sameWork ? 1 : 0) + (compatibility >= 65 ? 1 : compatibility < 35 ? -2 : 0);
        bond.affinity = clamp(bond.affinity + change, 0, 100);
        const reciprocal = (other.relationships || []).find(r => r.citizenId === citizen.id);
        if (reciprocal) reciprocal.affinity = bond.affinity;
        if (change > 0 && bond.affinity >= 70 && state.turn % 6 === 0) {
          citizen.needs.belonging = clamp(citizen.needs.belonging + 2, 0, 100);
          other.needs.belonging = clamp(other.needs.belonging + 2, 0, 100);
          citizen.memory.push({ turn: state.turn, text: "Spent time with " + other.name + " and strengthened a friendship." });
          other.memory.push({ turn: state.turn, text: "Spent time with " + citizen.name + " and strengthened a friendship." });
          citizen.memory = citizen.memory.slice(-8); other.memory = other.memory.slice(-8);
          citizen.activity = "socializing with " + other.name;
          other.activity = "socializing with " + citizen.name;
        }
      }
    }
  }
  function updateCitizens(state) {
    for (const c of state.citizens) {
      if (citizenInTransit(state, c.id)) { c.activity = "aboard passenger ferry"; c.goal = "travelling between islands"; continue; }
      c.needs.food = clamp(c.needs.food - (state.resources.food > 0 ? 3 : 12), 0, 100);
      c.needs.energy = clamp(c.needs.energy - (c.employment ? 3 : 2) + (state.resources.power > 0 ? 1 : 0), 0, 100);
      c.needs.safety = clamp(c.needs.safety + (state.nation.stability >= 60 ? 2 : -4), 0, 100);
      c.needs.belonging = clamp(c.needs.belonging + (state.nation.stability >= 55 ? 1 : -2), 0, 100);
      const lowest = Object.keys(c.needs).sort((x, y) => c.needs[x] - c.needs[y])[0];
      if (c.needs[lowest] < 35) {
        c.activity = lowest === "food" ? "seeking food" : lowest === "energy" ? "resting" : lowest === "safety" ? "seeking safety" : "meeting neighbors";
        c.goal = "restore " + lowest;
      } else if (c.employment) {
        const workplace = BUILDINGS[c.employment.facilityType]?.name || "facility";
        c.activity = c.destination ? "commuting to " + workplace : "working at " + workplace;
        c.goal = "contribute to " + workplace;
      } else {
        c.activity = ["cultivating fields", "building infrastructure", "maintaining systems", "trading goods", "studying new ideas", "caring for residents", "moving supplies", "crafting goods"][CITIZEN_ROLES.indexOf(c.role)];
      }
      c.mood = Math.round((c.needs.food + c.needs.energy + c.needs.safety + c.needs.belonging) / 4);
    }
    updateCitizenRelationships(state);
    for (const c of state.citizens) {
      if (state.turn % 5 === 0) {
        c.memory.push({ turn: state.turn, text: c.mood < 45 ? "Had a difficult day and needs support." : "Contributed as a " + c.role + " to the community." });
        c.memory = c.memory.slice(-8);
      }
    }
  }

  function updateRemoteCitizens(state) {
    const territories = new Map((state.world?.territories || []).map(territory => [territory.id, territory]));
    const districts = new Map();
    for (const district of state.world?.placedDistricts || []) {
      if (!district || !["residential", "commercial", "industrial", "agricultural"].includes(district.type)) continue;
      const territoryId = district.territoryId || "home";
      const counts = districts.get(territoryId) || { residential: 0, commercial: 0, industrial: 0, agricultural: 0 };
      counts[district.type]++;
      districts.set(territoryId, counts);
    }
    for (const citizen of state.world?.remoteCitizens || []) {
      const territory = territories.get(citizen.territoryId);
      if (!territory) continue;
      const rival = territory.owner !== "player" && territory.owner !== "unclaimed" ? state.rivals?.[territory.owner] : null;
      const local = districts.get(territory.id) || { residential: 0, commercial: 0, industrial: 0, agricultural: 0 };
      const foodAvailable = (Number(territory.stockpile?.food) || 0) > 0 ||
        (territory.owner === "player" ? state.resources.food > 0 : rival ? rival.resources.food > 0 : false);
      const stability = territory.owner === "player" ? state.nation.stability : rival ? rival.stability : 50;
      const housing = local.residential > 0 || territory.development >= 65;
      const community = local.residential > 0 || local.commercial > 0 || territory.population >= 65;
      const secure = (territory.garrison || 0) >= 2 || (territory.fortificationLevel || 0) > 0 || stability >= 70;

      citizen.needs = citizen.needs && typeof citizen.needs === "object" ? citizen.needs : {};
      citizen.needs.food = clamp((Number.isFinite(citizen.needs.food) ? citizen.needs.food : 70) + (foodAvailable ? 3 : -8), 0, 100);
      citizen.needs.energy = clamp((Number.isFinite(citizen.needs.energy) ? citizen.needs.energy : 65) + (housing ? (citizen.employment ? 1 : 2) : (citizen.employment ? -3 : -2)), 0, 100);
      citizen.needs.safety = clamp((Number.isFinite(citizen.needs.safety) ? citizen.needs.safety : 70) + (secure ? 2 : -4), 0, 100);
      citizen.needs.belonging = clamp((Number.isFinite(citizen.needs.belonging) ? citizen.needs.belonging : 60) + (community ? 2 : -1), 0, 100);
      citizen.mood = Math.round((citizen.needs.food + citizen.needs.energy + citizen.needs.safety + citizen.needs.belonging) / 4);

      if (territory.owner !== "player" && citizen.destination) {
        citizen.destination = null;
        citizen.memory = Array.isArray(citizen.memory) ? citizen.memory : [];
        citizen.memory.push({ turn: state.turn, text: "Paused exploration after " + territory.name + " changed control." });
        citizen.memory = citizen.memory.slice(-8);
      }
      if (citizenInTransit(state, citizen.id)) {
        citizen.activity = "aboard passenger ferry";
        citizen.goal = "travelling between islands";
        continue;
      }
      const lowest = Object.keys(citizen.needs).sort((a, b) => citizen.needs[a] - citizen.needs[b])[0];
      if (citizen.destination) {
        citizen.activity = "walking to waypoint";
        citizen.goal = "explore " + territory.name;
      } else if (citizen.needs[lowest] < 35) {
        citizen.activity = lowest === "food" ? "seeking food" : lowest === "energy" ? "resting" : lowest === "safety" ? "seeking safety" : "meeting neighbors";
        citizen.goal = "restore " + lowest;
      } else if (citizen.employment) {
        const workplace = BUILDINGS[citizen.employment.facilityType]?.name || "facility";
        citizen.activity = citizen.destination ? "commuting to " + workplace : "working at " + workplace;
        citizen.goal = "contribute to " + workplace;
      } else {
        citizen.activity = "working locally as " + String(citizen.role || "resident");
        citizen.goal = "support local community";
      }
      if (state.turn % 5 === 0) {
        citizen.memory = Array.isArray(citizen.memory) ? citizen.memory : [];
        citizen.memory.push({ turn: state.turn, text: citizen.mood < 45 ? "Had a difficult day; local needs require attention." : "Contributed to daily life in " + territory.name + "." });
        citizen.memory = citizen.memory.slice(-8);
      }
    }
  }

  function createInitialState(options = {}) {
    const defaultSeed = Math.floor(Math.random() * 0xffffffff) || 1;
    const seed = safeInt(options.seed, defaultSeed, 0xffffffff) || defaultSeed;
    const campaignId = CAMPAIGNS[options.campaignId] ? options.campaignId : "founding";
    const worldSize = options.worldSize === "expanded" ? "expanded" : "standard";
    const territories = createTerritories(seed, worldSize);
    const resourceNodes = createResourceDeposits(seed, territories);
    const nationProfiles = generateNationProfiles(seed, RIVAL_TEMPLATES);
    const identityById = new Map(nationProfiles.map(profile => [profile.id, profile]));
    const rivals = Object.fromEntries(RIVAL_TEMPLATES.map((r, i) => [r.id, createRival(r, i, identityById.get(r.id))]));
    const state = {
      schemaVersion: SAVE_VERSION, turn: 1, seed, citizens: createCitizens(100, seed),
      nation: { name: "New Horizon", government: "Republic", population: 100, stability: 80 },
      resources: { food: 120, materials: 105, credits: 180, science: 0, power: 20, influence: 20 },
      buildings: { farm: 2, workshop: 1, market: 1, academy: 1, power: 1, housing: 0 },
      technologies: [],
      market: { stock: { food: 400, materials: 300, ore: 240, goods: 180, power: 260 }, basePrices: { food: 2, materials: 4, ore: 5, goods: 8, power: 4 }, prices: { food: 2, materials: 4, ore: 5, goods: 8, power: 4 }, lastFlow: { food: 0, materials: 0, ore: 0, goods: 0, power: 0 } },
      rivals,
      diplomacy: { treaties: [], conflicts: [] },
      economy: { lastIncome: 0, lastExpenses: 0, lastBalance: 0, workforce: 0, employed: 0, production: { food: 0, materials: 0, ore: 0, goods: 0, credits: 0, science: 0, power: 0, capacity: 0, logistics: 0 }, consumption: { food: 0, materials: 0, ore: 0, power: 0 }, phase: "stable", deficitTurns: 0, recoveryTurns: 0 },
      campaign: { id: campaignId, completedObjectives: [], status: "active", phaseIndex: 0, buildingStart: 6, progress: { tradeVolume: 0, agreementsSigned: 0, crisesSurvived: 0, peacefulDisputes: 0 } },
      achievements: [], creations: [], events: [{ id: "history-1-0", turn: 1, text: "Your civilization was founded. The first chapter begins.", type: "milestone", details: { summary: "A new campaign begins with a developing economy and six neighboring nations.", affectedNationIds: ["player"] } }],
      creatorEconomy: { nextAdoptionId: 1, publications: [], commissions: [], adoptions: [], totalRoyalties: 0, royaltyTurn: 1, lastTurnRoyalties: 0 },
      world: { mapSize: worldSize, nextEventId: 1, activeEvents: [], processedEventIds: [], placedBuildings: [], placedRoads: [], placedDistricts: [], territories, resourceNodes, shippingRoutes: [], passengerRoutes: [], remoteCitizens: createRemoteCitizens(seed, territories), rivalFacilities: createRivalFacilities(seed, territories, rivals, resourceNodes) },
      status: "playing"
    };
    if (campaignId === "longwinter") {
      state.nation.population = 120; state.nation.stability = 58;
      state.resources.food = 66; state.resources.materials = 80; state.resources.credits = 210; state.resources.power = 18;
      state.buildings.farm = 1; state.buildings.workshop = 1; state.buildings.market = 1; state.buildings.academy = 0; state.buildings.power = 1;
      state.rivals.northreach.relation = -10;
    } else if (campaignId === "council") {
      state.nation.name = "New Horizon"; state.nation.population = 90;
      state.resources.food = 150; state.resources.materials = 135; state.resources.credits = 300; state.resources.science = 18;
      state.buildings.farm = 2; state.buildings.workshop = 2; state.buildings.market = 1; state.buildings.academy = 1; state.buildings.power = 1;
    }
    state.resources.ore = 48;
    state.resources.goods = 8;
    state.buildings.mine = 1;
    state.buildings.factory = 0;
    state.buildings.transport = 0;
    state.campaign.buildingStart = Object.values(state.buildings).reduce((a, b) => a + b, 0);
    state.events[0].text = campaignId === "founding" ? state.events[0].text : "Your nation entered the " + CAMPAIGNS[campaignId].name + " campaign.";
    const homeTerritory = state.world.territories.find(territory => territory.id === "home");
    if (homeTerritory) homeTerritory.population = state.nation.population;
    return state;
  }

  function validateSave(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Save must be a JSON object.");
    if (input.schemaVersion !== SAVE_VERSION) throw new Error("This save version is not supported.");
    if (!Number.isInteger(input.turn) || input.turn < 1 || input.turn > 10_000_000) throw new Error("Turn count is invalid.");
    if (!Number.isInteger(input.seed) || input.seed < 0 || input.seed > 0xffffffff) throw new Error("World seed is invalid.");
    if (!input.nation || typeof input.nation !== "object" || !input.resources || !input.buildings) throw new Error("Save is missing nation, resources, or building data.");
    const normalized = copy(input);
    normalizeCitizens(normalized);
    normalized.world = normalized.world || { nextEventId: 1, activeEvents: [], processedEventIds: [] };
    const needsRivalFacilityMigration = normalized.world.rivalFacilities === undefined;
    if (!needsRivalFacilityMigration && !Array.isArray(normalized.world.rivalFacilities)) throw new Error("Rival facility data is invalid.");
    if (!Array.isArray(normalized.world.placedBuildings)) normalized.world.placedBuildings = [];
    if (!Array.isArray(normalized.world.placedRoads)) normalized.world.placedRoads = [];
    if (!Array.isArray(normalized.world.placedDistricts)) normalized.world.placedDistricts = [];
    normalized.world.placedBuildings.forEach(item => { if (item && item.territoryId === undefined) item.territoryId = "home"; if (item && item.operational === undefined) item.operational = true; if (item && item.priority === undefined) item.priority = 1; if (item && item.level === undefined) item.level = 1; if (item && item.ledger === undefined) item.ledger = createFacilityLedger(); });
    normalized.world.placedRoads.forEach(item => { if (item && item.territoryId === undefined) item.territoryId = "home"; });
    normalized.world.placedDistricts.forEach(item => { if (item && item.territoryId === undefined) item.territoryId = "home"; });
    const needsTerritoryMigration = normalized.world.territories === undefined;
    if (needsTerritoryMigration) normalized.world.territories = createTerritories(normalized.seed);
    if (!Array.isArray(normalized.world.territories)) throw new Error("Territory data is invalid.");
    if (normalized.world.shippingRoutes === undefined) normalized.world.shippingRoutes = [];
    if (!Array.isArray(normalized.world.shippingRoutes)) throw new Error("Shipping route data is invalid.");
    if (normalized.world.passengerRoutes === undefined) normalized.world.passengerRoutes = [];
    if (!Array.isArray(normalized.world.passengerRoutes)) throw new Error("Passenger route data is invalid.");
    normalized.world.shippingRoutes.forEach(route => {
      if (route && route.ownerId === undefined) route.ownerId = "player";
    });
    for (const territory of normalized.world.territories) {
      if (!territory || typeof territory !== "object") continue;
      if (territory.harborLevel === undefined) territory.harborLevel = territory.id === "home" ? 1 : 0;
      if (territory.stockpile === undefined) territory.stockpile = createStockpile();
      else if (territory.stockpile && typeof territory.stockpile === "object" && !Array.isArray(territory.stockpile)) {
        for (const resource of SHIPPING_RESOURCES) if (territory.stockpile[resource] === undefined) territory.stockpile[resource] = 0;
      }
      if (territory.garrison === undefined) {
        const defaultUnits = territory.id === "home" ? 2 : territory.owner === "unclaimed" ? 0 : territory.owner === "ironmarch" ? 3 : 1;
        territory.garrison = Math.min(defaultUnits, garrisonCapacity(territory));
      }
      if (territory.fortificationLevel === undefined) territory.fortificationLevel = territory.owner === "ironmarch" ? 1 : 0;
    }
    // Older saves may have residents standing inside the initial building cluster.
    repairCitizenLocations(normalized);
    if (normalized.world.resourceNodes === undefined) normalized.world.resourceNodes = createResourceDeposits(normalized.seed, normalized.world.territories);
    if (!Array.isArray(normalized.world.resourceNodes)) throw new Error("Resource deposit data is invalid.");
    normalized.world.resourceNodes.forEach(node => { if (node && node.territoryId === undefined) node.territoryId = "home"; });
    if (needsTerritoryMigration) {
      const existingDepositIds = new Set(normalized.world.resourceNodes.map(node => node && node.id));
      for (const deposit of createResourceDeposits(normalized.seed, normalized.world.territories).filter(node => node.territoryId !== "home")) {
        if (!existingDepositIds.has(deposit.id)) normalized.world.resourceNodes.push(deposit);
      }
    }
    if (typeof normalized.nation.name !== "string" || normalized.nation.name.trim().length < 1 || normalized.nation.name.length > 48) throw new Error("Nation name must contain 1–48 characters.");
    if (typeof normalized.nation.government !== "string" || normalized.nation.government.length > 48) throw new Error("Government style is invalid.");
    if (!Number.isInteger(normalized.nation.population) || normalized.nation.population < 1 || normalized.nation.population > RESOURCE_LIMIT) throw new Error("Population is outside safe limits.");
    if (!Number.isInteger(normalized.nation.stability) || normalized.nation.stability < 0 || normalized.nation.stability > 100) throw new Error("Stability must be between 0 and 100.");
    for (const key of RESOURCE_KEYS) {
      if (!Number.isInteger(normalized.resources[key]) || normalized.resources[key] < 0 || normalized.resources[key] > RESOURCE_LIMIT) throw new Error("Resource value is invalid: " + key);
    }
    for (const id of Object.keys(BUILDINGS)) {
      const level = normalized.buildings[id];
      if (!Number.isInteger(level) || level < 0 || level > 10_000) throw new Error("Building level is invalid: " + id);
    }
    if (!Array.isArray(normalized.technologies) || normalized.technologies.some(id => !TECHNOLOGIES[id])) throw new Error("Technology list is invalid.");
    if (!normalized.market || !normalized.market.stock || !normalized.market.prices || !normalized.market.basePrices || !normalized.market.lastFlow || !normalized.rivals ||
        !normalized.diplomacy || !Array.isArray(normalized.diplomacy.treaties) || !Array.isArray(normalized.diplomacy.conflicts) ||
        !normalized.campaign || !Array.isArray(normalized.campaign.completedObjectives) ||
        !Array.isArray(normalized.achievements) || !Array.isArray(normalized.creations) || !Array.isArray(normalized.events) || !normalized.creatorEconomy) {
      throw new Error("Save is missing world simulation data.");
    }
    for (const key of MARKET_RESOURCES) {
      if (!Number.isInteger(normalized.market.stock[key]) || normalized.market.stock[key] < 0 || normalized.market.stock[key] > RESOURCE_LIMIT) throw new Error("Market stock is invalid.");
      if (!Number.isFinite(normalized.market.prices[key]) || normalized.market.prices[key] < 1 || normalized.market.prices[key] > 100) throw new Error("Market price is invalid.");
      if (!Number.isFinite(normalized.market.basePrices[key]) || normalized.market.basePrices[key] < 1 || normalized.market.basePrices[key] > 100) throw new Error("Market base price is invalid.");
      if (!Number.isInteger(normalized.market.lastFlow[key]) || Math.abs(normalized.market.lastFlow[key]) > RESOURCE_LIMIT) throw new Error("Market flow is invalid.");
    }
    if (!normalized.world || !Number.isInteger(normalized.world.nextEventId) || normalized.world.nextEventId < 1 || normalized.world.nextEventId > 10_000_000 ||
        !Array.isArray(normalized.world.activeEvents) || normalized.world.activeEvents.length > 8 ||
        !Array.isArray(normalized.world.processedEventIds) || normalized.world.processedEventIds.length > 500 ||
        new Set(normalized.world.processedEventIds).size !== normalized.world.processedEventIds.length ||
        normalized.world.processedEventIds.some(id => typeof id !== "string" || id.length > 64)) throw new Error("World event state is invalid.");
    if (normalized.world.placedBuildings.length > 10000 || normalized.world.placedBuildings.some(p => !p || !BUILDINGS[p.type] || !Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 48 || Math.abs(p.z) > 48 || typeof p.territoryId !== "string")) throw new Error("Building placement data is invalid.");
    if (normalized.world.placedBuildings.some(p => typeof p.operational !== "boolean")) throw new Error("Facility operating state is invalid.");
    if (normalized.world.placedBuildings.some(p => !Number.isInteger(p.level) || p.level < 1 || p.level > 3)) throw new Error("Facility level is invalid.");
    if (normalized.world.placedBuildings.some(p => !Number.isInteger(p.priority) || p.priority < 0 || p.priority > 2)) throw new Error("Facility priority is invalid.");
    if (normalized.world.placedBuildings.some(p => !validFacilityLedger(p.ledger, p.type, normalized.turn, p.level))) throw new Error("Facility production ledger data is invalid.");
    if (normalized.world.placedRoads.length > 10000 || normalized.world.placedRoads.some(r => !r || !r.from || !r.to || ![r.from.x,r.from.z,r.to.x,r.to.z].every(Number.isFinite) || [r.from.x,r.from.z,r.to.x,r.to.z].some(n => Math.abs(n)>48) || Math.hypot(r.to.x-r.from.x,r.to.z-r.from.z)<1 || typeof r.territoryId !== "string")) throw new Error("Road placement data is invalid.");
    const districtTypes = ["residential", "commercial", "industrial", "agricultural"];
    if (normalized.world.placedDistricts.length > 1000 || normalized.world.placedDistricts.some(d => !d || !districtTypes.includes(d.type) || !Number.isFinite(d.x) || !Number.isFinite(d.z) || Math.abs(d.x) > 48 || Math.abs(d.z) > 48 || !Number.isFinite(d.radius) || d.radius < 1.5 || d.radius > 3.5 || typeof d.territoryId !== "string")) throw new Error("District placement data is invalid.");
    if (normalized.world.mapSize === undefined) normalized.world.mapSize = normalized.world.territories.length === 15 ? "expanded" : "standard";
    if (!["standard", "expanded"].includes(normalized.world.mapSize)) throw new Error("World size is invalid.");
    const expectedTerritoryCount = normalized.world.mapSize === "expanded" ? 15 : 9;
    const territoryIds = new Set();
    if (normalized.world.territories.length !== expectedTerritoryCount || normalized.world.territories.some(territory => {
      if (!territory || typeof territory.id !== "string" || !territory.id || territory.id.length > 48 || territoryIds.has(territory.id) ||
          typeof territory.name !== "string" || !territory.name || territory.name.length > 64 ||
          !["player", "unclaimed"].includes(territory.owner) && !Object.hasOwn(normalized.rivals, territory.owner) ||
          !Number.isFinite(territory.x) || !Number.isFinite(territory.z) || Math.abs(territory.x) > 44 || Math.abs(territory.z) > 44 ||
          !Number.isFinite(territory.radius) || territory.radius < 4 || territory.radius > 16 ||
          !Number.isInteger(territory.population) || territory.population < 0 || territory.population > RESOURCE_LIMIT ||
          !Number.isInteger(territory.development) || territory.development < 0 || territory.development > 100 ||
          typeof territory.biome !== "string" || territory.biome.length > 32 ||
          !Number.isFinite(territory.phase) || territory.phase < 0 || territory.phase > Math.PI * 2 ||
          !Number.isInteger(territory.harborLevel) || territory.harborLevel < 0 || territory.harborLevel > 3 ||
          !Number.isInteger(territory.garrison) || territory.garrison < 0 || territory.garrison > 1000 || territory.garrison > garrisonCapacity(territory) ||
          !Number.isInteger(territory.fortificationLevel) || territory.fortificationLevel < 0 || territory.fortificationLevel > MAX_FORTIFICATION_LEVEL ||
          (territory.lastLostOwnerId !== undefined && territory.lastLostOwnerId !== "player" && !Object.hasOwn(normalized.rivals, territory.lastLostOwnerId)) ||
          (territory.lastLostTurn !== undefined && (!Number.isInteger(territory.lastLostTurn) || territory.lastLostTurn < 1 || territory.lastLostTurn > normalized.turn)) ||
          (territory.counterattackStatus !== undefined && !["available", "active", "repelled", "retaken", "expired", "unavailable", "withdrawn"].includes(territory.counterattackStatus)) ||
          (territory.counterattackForce !== undefined && (!Number.isInteger(territory.counterattackForce) || territory.counterattackForce < 0 || territory.counterattackForce > 6)) ||
          !territory.stockpile || typeof territory.stockpile !== "object" || Array.isArray(territory.stockpile) ||
          Object.keys(territory.stockpile).some(key => !SHIPPING_RESOURCES.includes(key)) ||
          SHIPPING_RESOURCES.some(key => !Number.isInteger(territory.stockpile[key]) || territory.stockpile[key] < 0 || territory.stockpile[key] > STOCKPILE_LIMIT) ||
          (territory.owner === "unclaimed" ? territory.claimedTurn !== null : (!Number.isInteger(territory.claimedTurn) || territory.claimedTurn < 1 || territory.claimedTurn > normalized.turn))) return true;
      territoryIds.add(territory.id);
      return false;
    })) throw new Error("Territory data is invalid.");
    if (needsRivalFacilityMigration) normalized.world.rivalFacilities = createRivalFacilities(normalized.seed, normalized.world.territories, normalized.rivals || {}, normalized.world.resourceNodes || []);
    normalizeRemoteCitizens(normalized);
    const citizenTerritories = new Map(normalized.world.territories.map(territory => [territory.id, territory]));
    if (normalized.citizens.some(citizen => {
      const territory = citizenTerritories.get(citizen.territoryId || "home");
      return !territory || !validRemoteCitizenPoint(citizen.location, territory) ||
        (citizen.destination !== null && !validRemoteCitizenPoint(citizen.destination, territory));
    })) throw new Error("Citizen navigation data is invalid.");
    const homeTerritory = normalized.world.territories.find(territory => territory.id === "home");
    if (!homeTerritory || homeTerritory.owner !== "player" || homeTerritory.x !== 0 || homeTerritory.z !== 0 || homeTerritory.harborLevel < 1) throw new Error("Home territory data is invalid.");
    const ownedPopulation = normalized.world.territories.filter(territory => territory.owner === "player")
      .reduce((sum, territory) => sum + territory.population, 0);
    const passengerPopulation = normalized.world.passengerRoutes.reduce((sum, route) =>
      sum + safeInt(route?.inTransit?.passengers, 0, RESOURCE_LIMIT), 0);
    if (ownedPopulation + passengerPopulation < 1 || ownedPopulation + passengerPopulation > RESOURCE_LIMIT ||
        normalized.nation.population !== ownedPopulation + passengerPopulation) {
      throw new Error("National population does not match player-controlled territories.");
    }
    const territoryById = new Map(normalized.world.territories.map(territory => [territory.id, territory]));
    const rivalFacilityIds = new Set();
    if (normalized.world.rivalFacilities.length > 10000 || normalized.world.rivalFacilities.some(facility => {
      const territory = territoryById.get(facility?.territoryId);
      if (!facility || typeof facility.id !== "string" || !facility.id || facility.id.length > 96 || rivalFacilityIds.has(facility.id) ||
          !Object.hasOwn(normalized.rivals || {}, facility.ownerId) || !territory || territory.id === "home" ||
          !RIVAL_FACILITY_TYPES.includes(facility.type) || !validRemoteCitizenPoint(facility, territory) ||
          !Number.isInteger(facility.level) || facility.level < 1 || facility.level > 3 || typeof facility.operational !== "boolean" ||
          !Number.isInteger(facility.priority) || facility.priority < 0 || facility.priority > 2 ||
          !validFacilityLedger(facility.ledger, facility.type, normalized.turn, facility.level)) return true;
      rivalFacilityIds.add(facility.id); return false;
    })) throw new Error("Rival facility data is invalid.");
    const routeIds = new Set();
    if (normalized.world.shippingRoutes.length > 50 || normalized.world.shippingRoutes.some(route => {
      if (!route) return true;
      const source = territoryById.get(route.sourceId);
      const destination = territoryById.get(route.destinationId);
      const international = !!route.partnerId;
      const partner = international && Object.hasOwn(normalized.rivals || {}, route.partnerId) ? normalized.rivals[route.partnerId] : null;
      const ownershipValid = international
        ? route.ownerId === "player" && !!partner &&
          ((source?.owner === "player" && destination?.owner === route.partnerId) ||
           (source?.owner === route.partnerId && destination?.owner === "player"))
        : source?.owner === route.ownerId && destination?.owner === route.ownerId;
      if (!route || typeof route.id !== "string" || !route.id || route.id.length > 64 || routeIds.has(route.id) ||
          !source || !destination || route.sourceId === route.destinationId ||
          (!international && route.sourceId === "home") ||
          typeof route.ownerId !== "string" || (route.ownerId !== "player" && (!normalized.rivals || !Object.hasOwn(normalized.rivals, route.ownerId))) ||
          (international && (!partner || route.ownerId !== "player" ||
            !INTERNATIONAL_TRADE_RESOURCES.includes(route.resource) ||
            !INTERNATIONAL_TRADE_TARIFFS.includes(route.tariffPercent) ||
            !Number.isInteger(route.unitPrice) || route.unitPrice < 1 || route.unitPrice > 120)) ||
          (!international && (route.partnerId !== undefined || route.tariffPercent !== undefined || route.unitPrice !== undefined)) ||
          !SHIPPING_RESOURCES.includes(route.resource) || !Number.isInteger(route.capacity) || route.capacity < 10 || route.capacity > 30 ||
          !Number.isInteger(route.travelTurns) || route.travelTurns < 1 || route.travelTurns > 5 ||
          !["active", "paused"].includes(route.status) ||
          (route.status === "active" && (!ownershipValid || source.harborLevel < 1 || destination.harborLevel < 1 ||
            (international && !hasActiveTradeAgreement(normalized, route.partnerId)))) ||
          !Number.isInteger(route.createdTurn) || route.createdTurn < 1 || route.createdTurn > normalized.turn ||
          !Number.isInteger(route.loadedTotal) || route.loadedTotal < 0 || route.loadedTotal > RESOURCE_LIMIT ||
          !Number.isInteger(route.deliveredTotal) || route.deliveredTotal < 0 || route.deliveredTotal > RESOURCE_LIMIT ||
          (route.lastLoadedTurn !== null && (!Number.isInteger(route.lastLoadedTurn) || route.lastLoadedTurn < route.createdTurn || route.lastLoadedTurn > normalized.turn)) ||
          (route.lastDeliveredTurn !== null && (!Number.isInteger(route.lastDeliveredTurn) || route.lastDeliveredTurn < route.createdTurn || route.lastDeliveredTurn > normalized.turn)) ||
          (route.inTransit !== null && (!route.inTransit || !Number.isInteger(route.inTransit.amount) || route.inTransit.amount < 1 || route.inTransit.amount > route.capacity ||
            !Number.isInteger(route.inTransit.remainingTurns) || route.inTransit.remainingTurns < 1 || route.inTransit.remainingTurns > route.travelTurns))) return true;
      routeIds.add(route.id);
      return false;
    })) throw new Error("Shipping route data is invalid.");
    const passengerRouteIds = new Set();
    const passengerRoutePairs = new Set();
    const passengerCitizenById = new Map([...normalized.citizens, ...(normalized.world.remoteCitizens || [])].map(citizen => [citizen.id, citizen]));
    const manifestCitizenIds = new Set();
    normalized.world.passengerRoutes.forEach(route => {
      if (route?.inTransit && typeof route.inTransit === "object" && route.inTransit.citizenIds === undefined) route.inTransit.citizenIds = [];
    });
    if (normalized.world.passengerRoutes.length > PASSENGER_ROUTE_LIMIT || normalized.world.passengerRoutes.some(route => {
      if (!route) return true;
      const source = territoryById.get(route.sourceId), destination = territoryById.get(route.destinationId);
      const pair = route.sourceId + ">" + route.destinationId;
      if (typeof route.id !== "string" || !route.id || route.id.length > 64 || passengerRouteIds.has(route.id) ||
          !source || !destination || route.sourceId === route.destinationId || passengerRoutePairs.has(pair) ||
          !["active", "paused"].includes(route.status) ||
          (route.status === "active" && (source.owner !== "player" || destination.owner !== "player" || source.harborLevel < 1 || destination.harborLevel < 1)) ||
          !Number.isInteger(route.capacity) || route.capacity < 12 || route.capacity > 24 ||
          !Number.isInteger(route.travelTurns) || route.travelTurns < 1 || route.travelTurns > 5 ||
          !Number.isInteger(route.createdTurn) || route.createdTurn < 1 || route.createdTurn > normalized.turn ||
          !Number.isInteger(route.loadedTotal) || route.loadedTotal < 0 || route.loadedTotal > RESOURCE_LIMIT ||
          !Number.isInteger(route.deliveredTotal) || route.deliveredTotal < 0 || route.deliveredTotal > RESOURCE_LIMIT ||
          (route.lastLoadedTurn !== null && (!Number.isInteger(route.lastLoadedTurn) || route.lastLoadedTurn < route.createdTurn || route.lastLoadedTurn > normalized.turn)) ||
          (route.lastDeliveredTurn !== null && (!Number.isInteger(route.lastDeliveredTurn) || route.lastDeliveredTurn < route.createdTurn || route.lastDeliveredTurn > normalized.turn)) ||
          (route.inTransit !== null && (!route.inTransit || !Number.isInteger(route.inTransit.passengers) || route.inTransit.passengers < 1 || route.inTransit.passengers > route.capacity ||
            !Number.isInteger(route.inTransit.remainingTurns) || route.inTransit.remainingTurns < 1 || route.inTransit.remainingTurns > route.travelTurns ||
            (route.inTransit.returning !== undefined && typeof route.inTransit.returning !== "boolean")))) return true;
      const manifest = route.inTransit?.citizenIds ?? [];
      if (!Array.isArray(manifest) || manifest.length > route.capacity || manifest.some(id => typeof id !== "string" || id.length > 64)) return true;
      for (const citizenId of manifest) {
        const citizen = passengerCitizenById.get(citizenId);
        if (!citizen || (citizen.territoryId || "home") !== route.sourceId || manifestCitizenIds.has(citizenId)) return true;
        manifestCitizenIds.add(citizenId);
      }
      passengerRouteIds.add(route.id);
      passengerRoutePairs.add(pair);
      return false;
    })) throw new Error("Passenger ferry route data is invalid.");
    const placementLimit = (territory, margin = 0.75) => territory.id === "home" ? 13.2 : Math.max(1, territory.radius - margin);
    const pointIsInside = (territory, x, z, margin = 0.75) =>
      Math.hypot(x - territory.x, z - territory.z) <= placementLimit(territory, margin);
    if (normalized.world.placedBuildings.some(item => {
      const territory = territoryById.get(item.territoryId);
      return !territory || territory.owner !== "player" || !pointIsInside(territory, item.x, item.z, 0.8);
    })) throw new Error("Building placement territory is invalid.");
    normalizeEmploymentAssignments(normalized);
    if (normalized.world.placedRoads.some(road => {
      const territory = territoryById.get(road.territoryId);
      return !territory || territory.owner !== "player" ||
        !pointIsInside(territory, road.from.x, road.from.z, 0.35) ||
        !pointIsInside(territory, road.to.x, road.to.z, 0.35);
    })) throw new Error("Road placement territory is invalid.");
    if (normalized.world.placedDistricts.some(district => {
      const territory = territoryById.get(district.territoryId);
      if (!territory || territory.owner !== "player") return true;
      if (territory.id === "home") return Math.abs(district.x) > 10.5 || Math.abs(district.z) > 10.5;
      const limit = Math.max(1, territory.radius - district.radius - 0.2);
      return Math.hypot(district.x - territory.x, district.z - territory.z) > limit;
    })) throw new Error("District placement data is invalid.");
    const depositIds = new Set();
    if (normalized.world.resourceNodes.length > 24 || normalized.world.resourceNodes.some(node => {
      if (!node || typeof node.id !== "string" || !node.id || node.id.length > 64 || depositIds.has(node.id) ||
          !Object.hasOwn(RESOURCE_SITE_OUTPUT, node.resource) ||
          !Number.isInteger(node.quantity) || node.quantity < 0 || node.quantity > RESOURCE_LIMIT ||
          !Number.isFinite(node.x) || !Number.isFinite(node.z) || Math.abs(node.x) > 48 || Math.abs(node.z) > 48 ||
          !territoryIds.has(node.territoryId) ||
          typeof node.operational !== "boolean" || typeof node.depleted !== "boolean" ||
          (node.depleted !== (node.quantity === 0)) ||
          (node.operatedSinceTurn !== null && (!Number.isInteger(node.operatedSinceTurn) || node.operatedSinceTurn < 1 || node.operatedSinceTurn > normalized.turn)) ||
          (node.operational && node.operatedSinceTurn === null)) return true;
      const territory = normalized.world.territories.find(item => item.id === node.territoryId);
      if (!territory || Math.hypot(node.x - territory.x, node.z - territory.z) > territory.radius + 0.2) return true;
      depositIds.add(node.id);
      return false;
    })) throw new Error("Resource deposit data is invalid.");
    for (const event of normalized.world.activeEvents) {
      const definition = event && WORLD_EVENT_CATALOG[event.key];
      if (!definition || typeof event.id !== "string" || event.id.length > 64 ||
          !Number.isInteger(event.startedTurn) || event.startedTurn < 1 || event.startedTurn > normalized.turn ||
          !Number.isInteger(event.remainingTurns) || event.remainingTurns < 0 || event.remainingTurns > 10 ||
          !["pending", "active"].includes(event.status) || !Array.isArray(event.affectedNationIds) || event.affectedNationIds.length > 7 ||
          event.affectedNationIds.some(id => id !== "player" && !normalized.rivals[id]) ||
          (event.status === "pending" && (!definition.choices || event.choiceId !== null)) ||
          (event.choiceId !== null && (!definition.choices || !definition.choices.some(choice => choice.id === event.choiceId))) ||
          (event.lastAppliedTurn !== undefined && (!Number.isInteger(event.lastAppliedTurn) || event.lastAppliedTurn < event.startedTurn || event.lastAppliedTurn > normalized.turn))) throw new Error("World event record is invalid.");
    }
    const eventIds = new Set();
    if (normalized.events.length > 500 || normalized.events.some(e => {
      if (!e || !Number.isInteger(e.turn) || e.turn < 1 || e.turn > normalized.turn || typeof e.text !== "string" || e.text.length > 240 || typeof e.type !== "string" || e.type.length > 32) return true;
      if (e.id !== undefined && (typeof e.id !== "string" || e.id.length > 64 || eventIds.has(e.id))) return true;
      if (e.id) eventIds.add(e.id);
      if (e.details !== undefined && (!e.details || typeof e.details !== "object" || typeof e.details.summary !== "string" || e.details.summary.length > 300 || !Array.isArray(e.details.affectedNationIds) || e.details.affectedNationIds.length > 7 || e.details.affectedNationIds.some(id => id !== "player" && !normalized.rivals[id]))) return true;
      return false;
    })) throw new Error("World history is invalid.");
    if (Object.keys(normalized.rivals).length > 50) throw new Error("Save contains too many rival nations.");
    for (const [rivalId, rival] of Object.entries(normalized.rivals)) {
      if (!rival || typeof rival.name !== "string" || rival.name.length > 48 || !Number.isInteger(rival.population) || rival.population < 1 || rival.population > RESOURCE_LIMIT || !rival.resources || !rival.buildings || typeof rival.stance !== "string" || typeof rival.activity !== "string" || rival.activity.length > 100 || !Array.isArray(rival.traits) || !Array.isArray(rival.treaties) || typeof rival.personality !== "string" || rival.personality.length > 48 || typeof rival.economicPriority !== "string" || rival.economicPriority.length > 48 || typeof rival.politicalPriority !== "string" || rival.politicalPriority.length > 48 || typeof rival.militaryPriority !== "string" || rival.militaryPriority.length > 48 || !Number.isFinite(rival.riskTolerance) || rival.riskTolerance < 0 || rival.riskTolerance > 1 || typeof rival.longTermObjective !== "string" || rival.longTermObjective.length > 128 || !Array.isArray(rival.memory) || rival.memory.length > 30) throw new Error("Rival nation data is invalid.");
      if (rival.plan !== null && (!rival.plan || !["build", "research"].includes(rival.plan.action) || typeof rival.plan.target !== "string" || rival.plan.target.length > 48 || typeof rival.plan.reason !== "string" || rival.plan.reason.length > 180 || !Number.isInteger(rival.plan.createdTurn) || rival.plan.createdTurn < 1 || rival.plan.createdTurn > normalized.turn || !Number.isInteger(rival.plan.reviewTurn) || rival.plan.reviewTurn < rival.plan.createdTurn || rival.plan.reviewTurn > normalized.turn + 4 ||
          (rival.plan.action === "build" && (!BUILDINGS[rival.plan.target] || !Number.isInteger(rival.plan.targetLevel) || rival.plan.targetLevel < 1 || rival.plan.targetLevel > 10_000)) ||
          (rival.plan.action === "research" && !TECHNOLOGIES[rival.plan.target]))) throw new Error("Rival strategic plan is invalid.");
      if (rival.memory.some(item => !item || !Number.isInteger(item.turn) || item.turn < 1 || item.turn > normalized.turn || typeof item.kind !== "string" || item.kind.length > 32 || typeof item.text !== "string" || item.text.length > 180 || !Number.isInteger(item.relationDelta) || Math.abs(item.relationDelta) > 200)) throw new Error("Rival historical memory is invalid.");
      if (!Number.isInteger(rival.relation) || rival.relation < -100 || rival.relation > 100) throw new Error("Diplomatic relation is invalid.");
      for (const key of RESOURCE_KEYS) {
        if (!Number.isInteger(rival.resources[key]) || rival.resources[key] < 0 || rival.resources[key] > RESOURCE_LIMIT) throw new Error("Rival resource value is invalid.");
      }
      for (const id of Object.keys(BUILDINGS)) {
        if (!Number.isInteger(rival.buildings[id]) || rival.buildings[id] < 0 || rival.buildings[id] > 10_000) throw new Error("Rival building level is invalid.");
      }
      if (!Array.isArray(rival.technologies) || rival.technologies.some(id => !TECHNOLOGIES[id])) throw new Error("Rival technology list is invalid.");
      if (rival.id !== rivalId) throw new Error("Rival identity does not match its save key.");
    }
    if (!normalized.economy || !["lastIncome", "lastExpenses", "workforce", "employed", "deficitTurns", "recoveryTurns"].every(key => Number.isInteger(normalized.economy[key]) && normalized.economy[key] >= 0 && normalized.economy[key] <= RESOURCE_LIMIT) ||
        !Number.isInteger(normalized.economy.lastBalance) || Math.abs(normalized.economy.lastBalance) > RESOURCE_LIMIT ||
        !["stable", "growth", "recession", "recovery"].includes(normalized.economy.phase) || !normalized.economy.production || !normalized.economy.consumption) throw new Error("Economic ledger is invalid.");
    for (const key of ["food", "materials", "ore", "goods", "credits", "science", "power", "capacity", "logistics"]) {
      if (!Number.isInteger(normalized.economy.production[key]) || normalized.economy.production[key] < 0 || normalized.economy.production[key] > RESOURCE_LIMIT) throw new Error("Economic production ledger is invalid.");
    }
    for (const key of ["food", "materials", "ore", "power"]) {
      if (!Number.isInteger(normalized.economy.consumption[key]) || normalized.economy.consumption[key] < 0 || normalized.economy.consumption[key] > RESOURCE_LIMIT) throw new Error("Economic consumption ledger is invalid.");
    }
    if (!CAMPAIGNS[normalized.campaign.id] || !["active", "victory", "defeat"].includes(normalized.campaign.status)) throw new Error("Campaign status is invalid.");
    if (!Number.isInteger(normalized.campaign.buildingStart) || normalized.campaign.buildingStart < 0 || normalized.campaign.buildingStart > 100_000 ||
        !Number.isInteger(normalized.campaign.phaseIndex) || normalized.campaign.phaseIndex < 0 || normalized.campaign.phaseIndex > CAMPAIGNS[normalized.campaign.id].phases.length ||
        !normalized.campaign.progress || !["tradeVolume", "agreementsSigned", "crisesSurvived", "peacefulDisputes"].every(key => Number.isInteger(normalized.campaign.progress[key]) && normalized.campaign.progress[key] >= 0 && normalized.campaign.progress[key] <= RESOURCE_LIMIT)) throw new Error("Campaign progression is invalid.");
    const objectiveIds = new Set(CAMPAIGNS[normalized.campaign.id].objectives.map(o => o.id));
    if (normalized.campaign.completedObjectives.some(id => !objectiveIds.has(id))) throw new Error("Campaign objective list is invalid.");
    if (normalized.achievements.length > 100 || normalized.achievements.some(a => typeof a !== "string" || a.length > 80)) throw new Error("Achievement list is invalid.");
    if (normalized.creations.length > MAX_CREATOR_PUBLICATIONS || normalized.creations.some(c => !c || typeof c.id !== "string" || !c.id || c.id.length > 96 || typeof c.title !== "string" || c.title.length > 64 || typeof c.creator !== "string" || c.creator.length < 1 || c.creator.length > 48 || c.creatorId !== creatorIdFor(c.creator) || typeof c.description !== "string" || c.description.length > 500 || typeof c.category !== "string" || c.category.length > 32 || (!CREATOR_EFFECTS[c.category] && !c.archived) || !Number.isInteger(c.createdTurn) || c.createdTurn < 1 || c.createdTurn > normalized.turn || typeof c.archived !== "boolean" || typeof c.commissioned !== "boolean" || (c.commissionedTurn !== null && (!Number.isInteger(c.commissionedTurn) || c.commissionedTurn < c.createdTurn || c.commissionedTurn > normalized.turn)) || (c.commissioned && (!CREATOR_EFFECTS[c.category] || !Number.isInteger(c.commissionedTurn))))) throw new Error("Creator registry is invalid.");
    if (new Set(normalized.creations.map(c => c.id)).size !== normalized.creations.length || normalized.creations.filter(c => c.commissioned).length > MAX_COMMISSIONED_CREATIONS) throw new Error("Creator registry is invalid.");
    const creatorEconomy = normalized.creatorEconomy;
    if (!Number.isInteger(creatorEconomy.nextAdoptionId) || creatorEconomy.nextAdoptionId < 1 || creatorEconomy.nextAdoptionId > 10_000_000 || !Array.isArray(creatorEconomy.publications) || creatorEconomy.publications.length > MAX_CREATOR_PUBLICATIONS || !Array.isArray(creatorEconomy.commissions) || creatorEconomy.commissions.length > MAX_CREATOR_PUBLICATIONS || !Array.isArray(creatorEconomy.adoptions) || creatorEconomy.adoptions.length > MAX_CREATOR_ADOPTIONS || !Number.isInteger(creatorEconomy.totalRoyalties) || creatorEconomy.totalRoyalties < 0 || creatorEconomy.totalRoyalties > MAX_CREATOR_ROYALTIES || !Number.isInteger(creatorEconomy.royaltyTurn) || creatorEconomy.royaltyTurn < 1 || creatorEconomy.royaltyTurn > normalized.turn || !Number.isInteger(creatorEconomy.lastTurnRoyalties) || creatorEconomy.lastTurnRoyalties < 0 || creatorEconomy.lastTurnRoyalties > 60) throw new Error("Creator economy state is invalid.");
    const publicationIds = new Set(), publicationById = new Map();
    for (const publication of creatorEconomy.publications) {
      if (!publication || typeof publication.id !== "string" || !publication.id || publicationIds.has(publication.id) || typeof publication.creatorId !== "string" || publication.creatorId.length < 1 || publication.creatorId.length > 48 || typeof publication.creator !== "string" || creatorIdFor(publication.creator) !== publication.creatorId || typeof publication.title !== "string" || publication.title.length < 1 || publication.title.length > 64 || typeof publication.category !== "string" || publication.category.length > 32 || (!CREATOR_EFFECTS[publication.category] && !normalized.creations.some(creation => creation.id === publication.id && creation.archived)) || !Number.isInteger(publication.turn) || publication.turn < 1 || publication.turn > normalized.turn) throw new Error("Creator publication record is invalid.");
      publicationIds.add(publication.id); publicationById.set(publication.id, publication);
    }
    if (normalized.creations.some(creation => {
      const publication = publicationById.get(creation.id);
      return !publication || publication.creatorId !== creation.creatorId || publication.title !== creation.title || publication.category !== creation.category || publication.turn !== creation.createdTurn;
    })) throw new Error("Creator publication index is invalid.");
    const commissionedIds = new Set();
    for (const commission of creatorEconomy.commissions) {
      const publication = commission && publicationById.get(commission.designId);
      if (!publication || commissionedIds.has(commission.designId) || commission.creatorId !== publication.creatorId || !Number.isInteger(commission.turn) || commission.turn < publication.turn || commission.turn > normalized.turn) throw new Error("Creator commission record is invalid.");
      commissionedIds.add(commission.designId);
    }
    if (normalized.creations.some(creation => creation.commissioned && !commissionedIds.has(creation.id))) throw new Error("Creator commission state is invalid.");
    const adoptionIds = new Set(), adoptionPairs = new Set(), activeAdopters = new Set();
    let maxAdoptionSequence = 0, calculatedRoyalties = 0, lastTurnRoyalties = 0;
    for (const adoption of creatorEconomy.adoptions) {
      const publication = adoption && publicationById.get(adoption.designId), pair = adoption && adoption.designId + ":" + adoption.rivalId;
      const sequence = adoption && /^creator-adoption-(\d+)$/.exec(adoption.id);
      if (!adoption || !sequence || adoptionIds.has(adoption.id) || adoptionPairs.has(pair) || !publication || adoption.creatorId !== publication.creatorId || !normalized.rivals[adoption.rivalId] || !Number.isInteger(adoption.firstAdoptedTurn) || adoption.firstAdoptedTurn < publication.turn || adoption.firstAdoptedTurn > normalized.turn || !Number.isInteger(adoption.lastAdoptedTurn) || adoption.lastAdoptedTurn < adoption.firstAdoptedTurn || adoption.lastAdoptedTurn > normalized.turn || typeof adoption.active !== "boolean" || !Number.isInteger(adoption.usageTurns) || adoption.usageTurns < 0 || adoption.usageTurns > normalized.turn || (adoption.lastUsedTurn !== null && (!Number.isInteger(adoption.lastUsedTurn) || adoption.lastUsedTurn < adoption.firstAdoptedTurn || adoption.lastUsedTurn > normalized.turn)) || (adoption.successfulUseTurn !== null && (!Number.isInteger(adoption.successfulUseTurn) || adoption.successfulUseTurn < adoption.firstAdoptedTurn || adoption.successfulUseTurn > normalized.turn)) || typeof adoption.rewardClaimed !== "boolean" || !Number.isInteger(adoption.rewardDemand) || adoption.rewardDemand < 0 || adoption.rewardDemand > 100 || !Number.isInteger(adoption.rewardCredits) || adoption.rewardCredits < 0 || adoption.rewardCredits > MAX_CREATOR_ROYALTY_PER_USE || (adoption.rewardClaimed !== (adoption.successfulUseTurn !== null)) || (adoption.rewardClaimed && adoption.rewardCredits > 5 + Math.floor(adoption.rewardDemand / 20)) || (!adoption.rewardClaimed && adoption.rewardCredits !== 0) || (adoption.active && (!publicationById.has(adoption.designId) || !normalized.creations.some(creation => creation.id === adoption.designId && !creation.archived) || activeAdopters.has(adoption.rivalId)))) throw new Error("Creator design usage record is invalid.");
      adoptionIds.add(adoption.id); adoptionPairs.add(pair); maxAdoptionSequence = Math.max(maxAdoptionSequence, Number(sequence[1]));
      if (adoption.active) activeAdopters.add(adoption.rivalId);
      if (adoption.rewardClaimed) { calculatedRoyalties += adoption.rewardCredits; if (adoption.successfulUseTurn === creatorEconomy.royaltyTurn) lastTurnRoyalties += adoption.rewardCredits; }
    }
    if (creatorEconomy.nextAdoptionId <= maxAdoptionSequence || calculatedRoyalties !== creatorEconomy.totalRoyalties || lastTurnRoyalties !== creatorEconomy.lastTurnRoyalties) throw new Error("Creator reward ledger is invalid.");
    if (normalized.diplomacy.treaties.length > 500 || normalized.diplomacy.conflicts.length > 500) throw new Error("Diplomatic history is too large.");
    for (const treaty of normalized.diplomacy.treaties) {
      if (!treaty || !normalized.rivals[treaty.rivalId] || !["trade", "research", "alliance", "non-aggression"].includes(treaty.kind) ||
          !["active", "expired"].includes(treaty.status) || !Number.isInteger(treaty.startedTurn) || treaty.startedTurn > normalized.turn) throw new Error("Diplomatic agreement is invalid.");
    }
    for (const conflict of normalized.diplomacy.conflicts) {
      const target = conflict?.targetTerritoryId
        ? normalized.world.territories.find(territory => territory.id === conflict.targetTerritoryId)
        : null;
      if (!conflict || !normalized.rivals[conflict.rivalId] || !["active", "peace", "resolved"].includes(conflict.status) ||
          !Number.isInteger(conflict.startedTurn) || conflict.startedTurn < 1 || conflict.startedTurn > normalized.turn ||
          !Number.isInteger(conflict.playerScore) || conflict.playerScore < 0 ||
          !Number.isInteger(conflict.rivalScore) || conflict.rivalScore < 0 ||
          (conflict.initiator !== undefined && !["player", "rival"].includes(conflict.initiator)) ||
          (conflict.assaultGarrison !== undefined && (!Number.isInteger(conflict.assaultGarrison) || conflict.assaultGarrison < 1 || conflict.assaultGarrison > 6)) ||
          (conflict.targetTerritoryId !== undefined && (typeof conflict.targetTerritoryId !== "string" ||
            conflict.targetTerritoryId.length > 48 || !target)) ||
          (conflict.initiator === "rival" && (!target || !Number.isInteger(conflict.assaultGarrison) ||
            (conflict.status === "active" && target.owner !== "player")))) {
        throw new Error("Conflict record is invalid.");
      }
    }
    if (!["playing", "victory", "defeat"].includes(normalized.status)) throw new Error("Game status is invalid.");
    return normalized;
  }

  function migrateSave(input) {
    if (input && input.schemaVersion === SAVE_VERSION) return validateSave(input);
    if (input && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24].includes(input.schemaVersion)) {
      const state = copy(input);
      state.campaign = state.campaign || { id: "founding", completedObjectives: [], status: "active" };
      if (!CAMPAIGNS[state.campaign.id]) state.campaign.id = "founding";
      if (!Number.isInteger(state.campaign.buildingStart)) {
        state.campaign.buildingStart = ["farm", "workshop", "market", "academy", "power", "housing"]
          .reduce((sum, id) => sum + safeInt((state.buildings || {})[id], 0, 10_000), 0);
      }
      normalizeCreatorRecords(state, input.schemaVersion === 6);
      migrateCreatorEconomy(state);
      state.achievements = Array.isArray(state.achievements) ? state.achievements : [];
      state.schemaVersion = SAVE_VERSION;
      addIndustryDefaults(state);
      normalizeCitizens(state);
      migrateNationalPopulation(state, input.schemaVersion);
      return validateSave(state);
    }
    if (input && !("schemaVersion" in input) && input.buildings && input.events) {
      const state = createInitialState();
      state.turn = safeInt(input.turn, 1, 10_000_000) || 1;
      state.nation.name = typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 48) : state.nation.name;
      state.nation.government = typeof input.government === "string" ? input.government.slice(0, 48) : state.nation.government;
      state.nation.population = safeInt(input.population, state.nation.population, RESOURCE_LIMIT) || 1;
      state.nation.stability = safeInt(input.stability, state.nation.stability, 100);
      for (const key of RESOURCE_KEYS) state.resources[key] = safeInt(input[key], state.resources[key]);
      for (const key of Object.keys(BUILDINGS)) state.buildings[key] = safeInt(input.buildings[key], state.buildings[key], 10_000);
      state.resources.science = safeInt(input.research, state.resources.science);
      state.resources.influence = safeInt(input.influence, state.resources.influence);
      state.technologies = Array.isArray(input.tech) ? input.tech.filter(id => TECHNOLOGIES[id]) : [];
      if (input.relations && typeof input.relations === "object") {
        for (const rival of Object.values(state.rivals)) {
          const template = RIVAL_TEMPLATES.find(item => item.id === rival.id);
          const legacyNames = [rival.name, template?.name].filter(name => typeof name === "string");
          const oldName = Object.keys(input.relations).find(name => legacyNames.some(candidate => name.toLowerCase() === candidate.toLowerCase()));
          if (oldName && Number.isFinite(input.relations[oldName])) rival.relation = clamp(Math.floor(input.relations[oldName]), -100, 100);
        }
      }
      state.events = input.events.filter(e => typeof e === "string").slice(-100).map((text, i) => ({ turn: Math.max(1, state.turn - i), text: text.slice(0, 240), type: "legacy" }));
      if (Array.isArray(input.creators)) state.creations = input.creators.filter(c => c && typeof c.title === "string").slice(0, 500).map((c, i) => ({
        id: "legacy-" + state.turn + "-" + i,
        creator: String(c.creator || "Unknown creator").slice(0, 48),
        title: c.title.slice(0, 64),
        category: String(c.category || "Design").slice(0, 32),
        description: String(c.description || "").slice(0, 500),
        createdTurn: state.turn, commissioned: false, commissionedTurn: null
      }));
      normalizeCreatorRecords(state);
      migrateCreatorEconomy(state);
      state.schemaVersion = SAVE_VERSION;
      addIndustryDefaults(state);
      migrateNationalPopulation(state);
      return validateSave(state);
    }
    throw new Error("Save is corrupt or from an unsupported version.");
  }

  function addIndustryDefaults(state) {
    for (const key of ["ore", "goods"]) state.resources[key] = safeInt(state.resources[key], key === "ore" ? 48 : 8);
    for (const id of Object.keys(BUILDINGS)) state.buildings[id] = safeInt(state.buildings[id], 0, 10_000);
    state.market.stock = state.market.stock || {};
    state.market.basePrices = state.market.basePrices || {};
    state.market.prices = state.market.prices || {};
    state.market.lastFlow = state.market.lastFlow || {};
    for (const [key, stock, price] of [["ore", 240, 5], ["goods", 180, 8], ["power", 260, 4]]) {
      state.market.stock[key] = safeInt(state.market.stock[key], stock);
      state.market.basePrices[key] = Number.isFinite(state.market.basePrices[key]) ? state.market.basePrices[key] : price;
      state.market.prices[key] = Number.isFinite(state.market.prices[key]) ? state.market.prices[key] : price;
      state.market.lastFlow[key] = safeInt(state.market.lastFlow[key], 0);
    }
    state.economy = state.economy || { lastIncome: 0, lastExpenses: 0, lastBalance: 0, workforce: 0, employed: 0, production: { food: 0, materials: 0, ore: 0, goods: 0, credits: 0, science: 0, power: 0, capacity: 0, logistics: 0 }, consumption: { food: 0, materials: 0, ore: 0, power: 0 }, phase: "stable", deficitTurns: 0, recoveryTurns: 0 };
    state.economy.production = state.economy.production || { food: 0, materials: 0, ore: 0, goods: 0, credits: 0, science: 0, power: 0, capacity: 0, logistics: 0 };
    state.economy.consumption = state.economy.consumption || { food: 0, materials: 0, ore: 0, power: 0 };
    for (const key of ["food", "materials", "ore", "goods", "credits", "science", "power", "capacity", "logistics"]) state.economy.production[key] = safeInt(state.economy.production[key], 0);
    for (const key of ["food", "materials", "ore", "power"]) state.economy.consumption[key] = safeInt(state.economy.consumption[key], 0);
    state.economy.phase = ["stable", "growth", "recession", "recovery"].includes(state.economy.phase) ? state.economy.phase : "stable";
    state.economy.deficitTurns = safeInt(state.economy.deficitTurns, 0, RESOURCE_LIMIT);
    state.economy.recoveryTurns = safeInt(state.economy.recoveryTurns, 0, 100);
    state.campaign = state.campaign || { id: "founding", completedObjectives: [], status: "active", buildingStart: 0 };
    state.campaign.progress = state.campaign.progress || {};
    for (const key of ["tradeVolume", "agreementsSigned", "crisesSurvived", "peacefulDisputes"]) state.campaign.progress[key] = safeInt(state.campaign.progress[key], 0);
    const campaign = CAMPAIGNS[state.campaign.id] || CAMPAIGNS.founding;
    state.campaign.completedObjectives = Array.isArray(state.campaign.completedObjectives) ? state.campaign.completedObjectives : [];
    let migratedPhase = 0;
    while (migratedPhase < campaign.phases.length && campaign.objectives.filter(o => o.phase === migratedPhase).every(o => state.campaign.completedObjectives.includes(o.id))) migratedPhase++;
    state.campaign.phaseIndex = Math.max(migratedPhase, Number.isInteger(state.campaign.phaseIndex) ? clamp(state.campaign.phaseIndex, 0, campaign.phases.length) : 0);
    state.world = state.world && typeof state.world === "object" ? state.world : { nextEventId: 1, activeEvents: [], processedEventIds: [] };
    state.world.nextEventId = safeInt(state.world.nextEventId, 1, 10_000_000) || 1;
    state.world.activeEvents = Array.isArray(state.world.activeEvents) ? state.world.activeEvents.filter(event => event && WORLD_EVENT_CATALOG[event.key]).slice(0, 8) : [];
    state.world.processedEventIds = Array.isArray(state.world.processedEventIds) ? [...new Set(state.world.processedEventIds.filter(id => typeof id === "string" && id.length <= 64))].slice(-500) : [];
    state.events = Array.isArray(state.events) ? state.events.slice(0, 500) : [];
    state.events.forEach((event, index) => { if (event && typeof event === "object" && !event.id) event.id = "legacy-history-" + state.turn + "-" + index; });
    state.rivals = state.rivals || {};
    RIVAL_TEMPLATES.forEach((template, index) => {
      if (!state.rivals[template.id]) state.rivals[template.id] = createRival(template, index);
    });
    for (const rival of Object.values(state.rivals)) {
      for (const key of ["ore", "goods", "influence"]) rival.resources[key] = safeInt(rival.resources[key], key === "ore" ? 36 : 10);
      for (const id of Object.keys(BUILDINGS)) rival.buildings[id] = safeInt(rival.buildings[id], 0, 10_000);
      rival.activity = typeof rival.activity === "string" ? rival.activity.slice(0, 100) : "Adapting industry";
      const template = RIVAL_TEMPLATES.find(r => r.id === rival.id) || RIVAL_TEMPLATES[0];
      rival.personality = typeof rival.personality === "string" ? rival.personality.slice(0, 48) : template.personality;
      rival.economicPriority = typeof rival.economicPriority === "string" ? rival.economicPriority.slice(0, 48) : template.economicPriority;
      rival.politicalPriority = typeof rival.politicalPriority === "string" ? rival.politicalPriority.slice(0, 48) : template.politicalPriority;
      rival.militaryPriority = typeof rival.militaryPriority === "string" ? rival.militaryPriority.slice(0, 48) : template.militaryPriority;
      rival.riskTolerance = Number.isFinite(rival.riskTolerance) ? clamp(rival.riskTolerance, 0, 1) : template.riskTolerance;
      rival.longTermObjective = typeof rival.longTermObjective === "string" ? rival.longTermObjective.slice(0, 128) : template.longTermObjective;
      rival.plan = rival.plan && typeof rival.plan === "object" ? rival.plan : null;
      rival.memory = Array.isArray(rival.memory) ? rival.memory.slice(0, 30) : [];
    }
  }

  function nextRandom(state) {
    let value = state.seed >>> 0;
    value = (value * 1664525 + 1013904223) >>> 0;
    state.seed = value;
    return value / 4294967296;
  }
  function addEvent(state, text, type = "world", details) {
    const world = state.world || (state.world = { nextEventId: 1, activeEvents: [], processedEventIds: [] });
    const id = "history-" + state.turn + "-" + world.nextEventId++;
    const entry = { id, turn: state.turn, text: String(text).slice(0, 240), type };
    if (details) entry.details = { summary: String(details.summary || "").slice(0, 300), affectedNationIds: Array.isArray(details.affectedNationIds) ? details.affectedNationIds.slice(0, 7) : [] };
    state.events.unshift(entry);
    state.events = state.events.slice(0, 500);
  }
  function hasTech(state, id) { return state.technologies.includes(id); }
  function worldEventInfo(key) { return WORLD_EVENT_CATALOG[key] ? copy(WORLD_EVENT_CATALOG[key]) : null; }
  function campaignProgress(state, key, amount = 1) {
    if (!state.campaign.progress) state.campaign.progress = { tradeVolume: 0, agreementsSigned: 0, crisesSurvived: 0, peacefulDisputes: 0 };
    state.campaign.progress[key] = clamp((state.campaign.progress[key] || 0) + amount, 0, RESOURCE_LIMIT);
  }
  function createWorldEvent(state, key, flow) {
    const definition = WORLD_EVENT_CATALOG[key];
    if (!definition || state.world.activeEvents.some(event => event.key === key) || state.world.activeEvents.filter(event => event.status === "pending").length) return null;
    const rivalIds = Object.keys(state.rivals);
    let affectedNationIds = ["player"];
    if (!["natural_disaster", "diplomatic_dispute", "international_conflict"].includes(key)) affectedNationIds = ["player", ...rivalIds];
    if (key === "natural_disaster") affectedNationIds = [nextRandom(state) < 0.5 ? "player" : rivalIds[Math.floor(nextRandom(state) * rivalIds.length)]];
    if (key === "diplomatic_dispute") affectedNationIds = [rivalIds.slice().sort((a, b) => state.rivals[a].relation - state.rivals[b].relation)[0]];
    if (key === "international_conflict") {
      const first = Math.floor(nextRandom(state) * rivalIds.length), second = (first + 1 + Math.floor(nextRandom(state) * (rivalIds.length - 1))) % rivalIds.length;
      affectedNationIds = [rivalIds[first], rivalIds[second]];
    }
    const id = "world-" + state.turn + "-" + state.world.nextEventId++;
    const event = { id, key, startedTurn: state.turn, remainingTurns: definition.duration, status: definition.choices ? "pending" : "active", choiceId: null, affectedNationIds, lastAppliedTurn: state.turn };
    state.world.activeEvents.unshift(event);
    if (state.world.activeEvents.length > 8) state.world.activeEvents.pop();
    if (key === "food_shortage") { flow.food -= 30; state.nation.stability = Math.max(0, state.nation.stability - 4); }
    if (key === "tech_breakthrough") {
      state.resources.science = clamp(state.resources.science + 18, 0, RESOURCE_LIMIT);
      for (const rival of Object.values(state.rivals)) rival.resources.science = clamp(rival.resources.science + (rival.traits.includes("research") ? 18 : 6), 0, RESOURCE_LIMIT);
    }
    if (key === "financial_crisis") {
      state.resources.credits = Math.floor(state.resources.credits * 0.85);
      for (const rival of Object.values(state.rivals)) rival.resources.credits = Math.floor(rival.resources.credits * 0.85);
    }
    if (key === "trade_disruption") for (const resource of MARKET_RESOURCES) flow[resource] -= 15;
    if (key === "natural_disaster") {
      const target = affectedNationIds[0];
      if (target === "player") { state.resources.food = Math.max(0, state.resources.food - 25); state.nation.stability = Math.max(0, state.nation.stability - 5); }
      else { const rival = state.rivals[target]; rival.resources.food = Math.max(0, rival.resources.food - 25); rival.stability = Math.max(0, rival.stability - 5); rememberRival(rival, state.turn, "disaster", "A natural disaster damaged regional food stores"); }
    }
    if (key === "political_instability") {
      state.nation.stability = Math.max(0, state.nation.stability - 8);
      for (const rival of Object.values(state.rivals)) rival.stability = Math.max(0, rival.stability - 4);
    }
    if (key === "diplomatic_dispute") {
      const rival = state.rivals[affectedNationIds[0]]; rival.relation = clamp(rival.relation - 12, -100, 100);
      rememberRival(rival, state.turn, "dispute", "A public dispute strained relations", -12);
    }
    if (key === "international_conflict") {
      for (const rivalId of affectedNationIds) { const rival = state.rivals[rivalId]; rival.relation = clamp(rival.relation - 18, -100, 100); rival.stance = rival.traits.includes("military") ? "Reassessing strategic risk" : "Monitoring regional conflict"; rememberRival(rival, state.turn, "international-conflict", "International conflict raised regional tensions", -18); }
      for (const resource of MARKET_RESOURCES) flow[resource] -= 6;
    }
    if (key === "resource_discovery") state.resources.ore = clamp(state.resources.ore + 18, 0, RESOURCE_LIMIT);
    if (definition.crisis && definition.duration === 0) campaignProgress(state, "crisesSurvived");
    const response = definition.choices ? "A response is required before the next turn." : definition.duration ? "Effects continue for " + definition.duration + " turns." : "The immediate effects have been recorded.";
    addEvent(state, definition.title + ". " + response, definition.crisis ? "crisis" : "world", { summary: definition.description, affectedNationIds });
    for (const rival of Object.values(state.rivals)) {
      if (key === "energy_crisis" && (rival.traits.includes("industry") || rival.traits.includes("security"))) rival.stance = "Securing alternative energy";
      if (key === "food_shortage" && rival.traits.includes("agriculture")) rival.stance = "Expanding food exports";
      if (key === "tech_breakthrough" && rival.traits.includes("research")) rival.stance = "Investing in new research";
      if (key === "trade_disruption" && rival.traits.includes("commerce")) rival.stance = "Negotiating alternate trade routes";
      rememberRival(rival, state.turn, "world-event", definition.title);
    }
    return event;
  }
  function resolveWorldEvent(state, eventId, choiceId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const event = state.world.activeEvents.find(item => item.id === eventId);
    const definition = event && WORLD_EVENT_CATALOG[event.key];
    if (!event || event.status !== "pending" || !definition || state.world.processedEventIds.includes(eventId)) throw new Error("World event is no longer awaiting a response.");
    const choice = definition.choices.find(item => item.id === choiceId);
    if (!choice) throw new Error("World event response is invalid.");
    if (event.key === "energy_crisis" && choiceId === "import") {
      if (state.resources.credits < 25 || state.market.stock.power < 10 || state.resources.power + 10 > RESOURCE_LIMIT) throw new Error("Emergency power import is unavailable or unaffordable.");
      state.resources.credits -= 25; state.market.stock.power -= 10; state.resources.power += 10;
    }
    if (event.key === "food_shortage" && choiceId === "buy_grain") {
      if (state.resources.credits < 30 || state.market.stock.food < 20 || state.resources.food + 20 > RESOURCE_LIMIT) throw new Error("Emergency grain purchase is unavailable or unaffordable.");
      state.resources.credits -= 30; state.market.stock.food -= 20; state.resources.food += 20;
    }
    if (event.key === "food_shortage" && choiceId === "ration") event.remainingTurns = Math.max(event.remainingTurns, 2);
    if (event.key === "trade_disruption" && choiceId === "escort") {
      if (state.resources.credits < 18) throw new Error("Convoy escorts require 18 credits.");
      state.resources.credits -= 18;
    }
    if (event.key === "diplomatic_dispute") {
      const rival = state.rivals[event.affectedNationIds[0]];
      if (choiceId === "envoys") { if (state.resources.credits < 20) throw new Error("Conciliatory envoys require 20 credits."); state.resources.credits -= 20; rival.relation = clamp(rival.relation + 10, -100, 100); campaignProgress(state, "peacefulDisputes"); }
      else rival.relation = clamp(rival.relation - 5, -100, 100);
      rememberRival(rival, state.turn, "dispute-response", choiceId === "envoys" ? "The player sent conciliatory envoys" : "The player stood firm during a dispute", choiceId === "envoys" ? 10 : -5);
    }
    if (event.key === "infrastructure_opportunity" && choiceId === "cofund") {
      if (state.resources.materials < 20 || state.resources.credits < 30 || state.buildings.transport >= 8) throw new Error("The transport project is unaffordable or already at capacity.");
      state.resources.materials -= 20; state.resources.credits -= 30; state.buildings.transport++;
    }
    event.choiceId = choiceId; event.status = "active";
    state.world.processedEventIds.push(eventId);
    state.world.processedEventIds = state.world.processedEventIds.slice(-500);
    addEvent(state, "Response to " + definition.title + ": " + choice.label + ".", "decision", { summary: choice.detail, affectedNationIds: event.affectedNationIds });
    updateObjectives(state);
    return state;
  }
  function autoResolvePendingWorldEvents(state) {
    const defaults = { energy_crisis: "ration", food_shortage: "ration", trade_disruption: "wait", diplomatic_dispute: "stand_firm", infrastructure_opportunity: "decline" };
    for (const event of state.world.activeEvents.filter(item => item.status === "pending")) resolveWorldEvent(state, event.id, defaults[event.key]);
  }
  function applyOngoingWorldEvents(state, flow) {
    for (const event of state.world.activeEvents) {
      if (event.status !== "active" || event.remainingTurns <= 0 || event.lastAppliedTurn === state.turn) continue;
      if (event.key === "energy_crisis") {
        const draw = event.choiceId === "ration" ? 2 : 4;
        state.resources.power = Math.max(0, state.resources.power - draw);
        for (const rival of Object.values(state.rivals)) rival.resources.power = Math.max(0, rival.resources.power - 4);
        flow.power -= draw + 4 * Object.keys(state.rivals).length;
      }
      if (event.key === "food_shortage") { flow.food -= 18; state.nation.stability = Math.max(0, state.nation.stability - 2); }
      if (event.key === "trade_disruption") for (const resource of MARKET_RESOURCES) flow[resource] -= event.choiceId === "escort" ? 4 : 15;
      if (event.key === "financial_crisis") state.nation.stability = Math.max(0, state.nation.stability - 1);
      if (event.key === "political_instability") { state.nation.stability = Math.max(0, state.nation.stability - 2); for (const rival of Object.values(state.rivals)) rival.stability = Math.max(0, rival.stability - 1); }
      if (event.key === "international_conflict") for (const resource of MARKET_RESOURCES) flow[resource] -= 6;
      if (event.key === "industrial_revolution") state.world.industrialBoostTurn = state.turn;
      event.remainingTurns--; event.lastAppliedTurn = state.turn;
      if (event.remainingTurns === 0) {
        if (WORLD_EVENT_CATALOG[event.key].crisis) campaignProgress(state, "crisesSurvived");
        addEvent(state, WORLD_EVENT_CATALOG[event.key].title + " has ended.", "world", { summary: "The temporary world modifier has expired.", affectedNationIds: event.affectedNationIds });
      }
    }
  }
  function worldEventActiveThisTurn(state, key) {
    return state.world.activeEvents.some(event => event.key === key && event.status === "active" && (event.remainingTurns > 0 || event.lastAppliedTurn === state.turn));
  }
  function factorFor(id, technologies) {
    return Object.values(TECHNOLOGIES).filter(t => t.effect === id && technologies.includes(Object.keys(TECHNOLOGIES).find(k => TECHNOLOGIES[k] === t)))
      .reduce((factor, t) => factor * t.factor, 1);
  }
  function productionFor(buildings, technologies = [], employmentBonusByType = null) {
    const production = { food: 0, materials: 0, ore: 0, goods: 0, credits: 0, science: 0, power: 0, capacity: 0, logistics: 0 };
    for (const [id, definition] of Object.entries(BUILDINGS)) {
      const level = Number.isFinite(buildings[id]) ? Math.max(0, Math.floor(buildings[id])) : 0;
      for (const [key, amount] of Object.entries(definition.production)) {
        production[key] += Math.floor(level * amount * factorFor(id, technologies) * (1 + Math.max(0, Math.min(.25, Number(employmentBonusByType?.[id]) || 0))));
      }
    }
    return production;
  }
  const JOBS_PER_LEVEL = { farm: 4, mine: 5, workshop: 5, factory: 8, transport: 4, market: 3, academy: 4, power: 4, housing: 1 };
  const JOBS_PER_DISTRICT = { residential: 1, commercial: 3, industrial: 5, agricultural: 4 };
  const FACILITY_LEDGER_OUTPUT_KEYS = Object.freeze([...RESOURCE_KEYS, "capacity", "logistics"]);
  const FACILITY_LEDGER_INPUT_KEYS = Object.freeze(["materials", "ore", "power"]);
  const FACILITY_LEDGER_STATUSES = Object.freeze(["idle", "commuting", "inactive", "shortage", "storage-full", "operating", "paused"]);
  function emptyFacilityAmounts(keys) { return Object.fromEntries(keys.map(key => [key, 0])); }
  function createFacilityLedger() {
    return {
      lastTurn: 0, status: "idle", reason: "Awaiting assigned workers.",
      assignedWorkers: 0, activeWorkers: 0, staffingPercent: 0,
      lastInputs: emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS),
      lastOutputs: emptyFacilityAmounts(FACILITY_LEDGER_OUTPUT_KEYS),
      totalInputs: emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS),
      totalOutputs: emptyFacilityAmounts(FACILITY_LEDGER_OUTPUT_KEYS)
    };
  }
  function validFacilityLedger(ledger, type, turn, level = 1) {
    const capacity = JOBS_PER_LEVEL[type] * (Number.isInteger(level) ? clamp(level, 1, 3) : 1);
    const validAmounts = (record, keys) => !!record && typeof record === "object" && !Array.isArray(record) &&
      Object.keys(record).every(key => keys.includes(key)) &&
      keys.every(key => Number.isInteger(record[key]) && record[key] >= 0 && record[key] <= RESOURCE_LIMIT);
    return !!ledger && typeof ledger === "object" && !Array.isArray(ledger) &&
      Number.isInteger(ledger.lastTurn) && ledger.lastTurn >= 0 && ledger.lastTurn <= turn &&
      FACILITY_LEDGER_STATUSES.includes(ledger.status) &&
      typeof ledger.reason === "string" && ledger.reason.length <= 160 &&
      Number.isInteger(ledger.assignedWorkers) && ledger.assignedWorkers >= 0 && ledger.assignedWorkers <= capacity &&
      Number.isInteger(ledger.activeWorkers) && ledger.activeWorkers >= 0 && ledger.activeWorkers <= ledger.assignedWorkers &&
      Number.isInteger(ledger.staffingPercent) && ledger.staffingPercent >= 0 && ledger.staffingPercent <= 100 &&
      validAmounts(ledger.lastInputs, FACILITY_LEDGER_INPUT_KEYS) &&
      validAmounts(ledger.lastOutputs, FACILITY_LEDGER_OUTPUT_KEYS) &&
      validAmounts(ledger.totalInputs, FACILITY_LEDGER_INPUT_KEYS) &&
      validAmounts(ledger.totalOutputs, FACILITY_LEDGER_OUTPUT_KEYS);
  }
  function facilityIdForPlacement(placement) {
    const type = placement?.type, territoryId = placement?.territoryId || "home";
    const x = Number(placement?.x), z = Number(placement?.z);
    if (!JOBS_PER_LEVEL[type] || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    return [type, territoryId, x.toFixed(2), z.toFixed(2)].join("|");
  }
  function employmentResidents(state) { return [...(state.citizens || []), ...(state.world?.remoteCitizens || [])]; }
  function employmentWorkPoint(state, placement) {
    const territory = (state.world?.territories || []).find(item => item.id === (placement.territoryId || "home"));
    if (!territory) throw new Error("The facility island could not be found.");
    const x = Number(placement.x), z = Number(placement.z), obstacles = territory.id === "home"
      ? citizenHomeObstacles(state)
      : (state.world?.placedBuildings || []).filter(item => (item.territoryId || "home") === territory.id).map(item => ({ x: item.x, z: item.z, radius: item.type === "farm" ? .92 : item.type === "factory" ? .84 : .72 }));
    if (territory.id !== "home" && territory.garrison > 0) obstacles.push({ x: territory.x - territory.radius * .13, z: territory.z + territory.radius * .12, radius: .42 });
    if (territory.id !== "home" && territory.fortificationLevel > 0) {
      const count = Math.min(6, territory.fortificationLevel * 2), ring = territory.radius * .52;
      for (let i = 0; i < count; i++) { const angle = (territory.phase || 0) + i * Math.PI * 2 / count; obstacles.push({ x: territory.x + Math.cos(angle) * ring, z: territory.z + Math.sin(angle) * ring, radius: .3 }); }
    }
    const candidates = [
      { x: x + 1.7, z }, { x: x - 1.7, z }, { x, z: z + 1.7 }, { x, z: z - 1.7 },
      { x: x + 1.25, z: z + 1.25 }, { x: x - 1.25, z: z + 1.25 },
      { x: x + 1.25, z: z - 1.25 }, { x: x - 1.25, z: z - 1.25 }
    ];
    const point = candidates.map(item => ({ x: Number(item.x.toFixed(2)), z: Number(item.z.toFixed(2)) }))
      .find(item => validRemoteCitizenPoint(item, territory) && !obstacles.some(obstacle => Math.hypot(item.x - obstacle.x, item.z - obstacle.z) < obstacle.radius + .22));
    if (!point) throw new Error("No safe worker access point is available beside this facility.");
    return point;
  }
  function employmentSnapshot(state) {
    const residents = employmentResidents(state), territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    const facilities = (state.world?.placedBuildings || []).map(placement => {
      const territoryId = placement.territoryId || "home", territory = territories.get(territoryId), facilityId = facilityIdForPlacement(placement);
      if (!facilityId || territory?.owner !== "player") return null;
      const workers = residents.filter(citizen => citizen.employment?.facilityId === facilityId);
      const activeWorkers = workers.filter(citizen => {
        const workPoint = citizen.employment?.workPoint;
        const atWork = !!workPoint && !citizen.destination &&
          Number.isFinite(citizen.location?.x) && Number.isFinite(citizen.location?.z) &&
          Math.hypot(citizen.location.x - workPoint.x, citizen.location.z - workPoint.z) <= .75;
        return atWork && !citizenInTransit(state, citizen.id) &&
          ["food", "energy", "safety", "belonging"].every(key => (Number(citizen.needs?.[key]) || 0) >= 20) &&
          (Number(citizen.mood) || 0) >= 30;
      });
      const bonusPercent = Math.min(25, activeWorkers.length * 5);
      return { facilityId, type: placement.type, territoryId, x: placement.x, z: placement.z,
        operational: placement.operational !== false, priority: Number.isInteger(placement.priority) ? placement.priority : 1, level: Number.isInteger(placement.level) ? placement.level : 1,
        capacity: JOBS_PER_LEVEL[placement.type] * (Number.isInteger(placement.level) ? placement.level : 1), assigned: workers.length, active: activeWorkers.length, bonusPercent,
        ledger: copy(placement.ledger || createFacilityLedger()),
        workers: workers.map(citizen => ({ id: citizen.id, name: citizen.name, role: citizen.role, activity: citizen.activity, active: activeWorkers.includes(citizen) })) };
    }).filter(Boolean);
    const productionBonusByType = {};
    for (const type of Object.keys(JOBS_PER_LEVEL)) {
      const levels = safeInt(state.buildings?.[type], 0, 10_000);
      const totalBonus = facilities.filter(facility => facility.type === type).reduce((sum, facility) => sum + facility.bonusPercent / 100, 0);
      productionBonusByType[type] = levels > 0 ? Math.min(.25, totalBonus / levels) : 0;
    }
    return { facilities, assignedWorkers: facilities.reduce((sum, facility) => sum + facility.assigned, 0),
      activeWorkers: facilities.reduce((sum, facility) => sum + facility.active, 0), productionBonusByType };
  }
  function unplacedBuildingLevels(state) {
    const levels = Object.fromEntries(Object.keys(BUILDINGS).map(type => [type, safeInt(state.buildings?.[type], 0, 10_000)]));
    for (const placement of state.world?.placedBuildings || []) {
      if (Object.hasOwn(levels, placement?.type)) levels[placement.type] = Math.max(0, levels[placement.type] - (Number.isInteger(placement.level) ? placement.level : 1));
    }
    return levels;
  }
  function facilityProductionPlan(state, homeInventory, commit = false, employment = null) {
    const production = { food: 0, materials: 0, ore: 0, goods: 0, credits: 0, science: 0, power: 0, capacity: 0, logistics: 0 };
    const inputs = emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS), regional = {};
    const territories = new Map((state.world?.territories || []).map(territory => [territory.id, territory]));
    const workforce = employment || employmentSnapshot(state);
    const workforceById = new Map(workforce.facilities.map(item => [item.facilityId, item]));
    const inventoryByTerritory = new Map();
    for (const territory of territories.values()) inventoryByTerritory.set(territory.id,
      territory.id === "home" ? homeInventory : commit ? territory.stockpile : { ...(territory.stockpile || createStockpile()) });
    const region = territoryId => {
      if (!regional[territoryId]) regional[territoryId] = { production: emptyFacilityAmounts(FACILITY_LEDGER_OUTPUT_KEYS), consumption: emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS) };
      return regional[territoryId];
    };
    const entries = (state.world?.placedBuildings || []).map((placement, index) => ({ placement, index }))
      .sort((a, b) => (Number.isInteger(b.placement.priority) ? b.placement.priority : 1) - (Number.isInteger(a.placement.priority) ? a.placement.priority : 1) ||
        Number(a.placement.type === "factory") - Number(b.placement.type === "factory") || a.index - b.index);
    const facilities = [];
    for (const { placement } of entries) {
      const facilityId = facilityIdForPlacement(placement), territoryId = placement.territoryId || "home";
      const territory = territories.get(territoryId), summary = workforceById.get(facilityId);
      const assigned = summary?.assigned || 0, active = summary?.active || 0, level = Number.isInteger(placement.level) ? placement.level : 1, capacity = JOBS_PER_LEVEL[placement.type] * level;
      const ledger = placement.ledger || createFacilityLedger();
      const lastInputs = emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS), lastOutputs = emptyFacilityAmounts(FACILITY_LEDGER_OUTPUT_KEYS);
      let status = "inactive", reason = "Island is not controlled by your nation.", staffing = 0;
      const inventory = inventoryByTerritory.get(territoryId);
      if (territory?.owner === "player" && inventory && placement.operational === false) {
        status = "paused"; reason = "Production is paused by the nation owner.";
      } else if (territory?.owner === "player" && inventory) {
        const passive = placement.type === "housing";
        staffing = passive ? 1 : active / capacity;
        if (!passive && assigned === 0) {
          status = "idle"; reason = "No residents are assigned to this facility.";
        } else if (!passive && active === 0) {
          status = "commuting"; reason = "Assigned residents have not reached the workplace or are unavailable.";
        } else {
          const definition = BUILDINGS[placement.type], multiplier = 1 + (summary?.bonusPercent || 0) / 100;
          const desired = {};
          for (const [resource, rate] of Object.entries(definition.production)) desired[resource] = Math.floor(rate * level * factorFor(placement.type, state.technologies) * staffing * multiplier);
          let storageBlocked = false;
          const outputAmounts = {};
          for (const [resource, amount] of Object.entries(desired)) {
            let deliverable = amount;
            if (territoryId === "home" && RESOURCE_KEYS.includes(resource)) {
              const room = Math.max(0, RESOURCE_LIMIT - (inventory[resource] || 0));
              if (placement.type === "factory" && room < amount) storageBlocked = true;
              deliverable = Math.min(amount, room);
            } else if (territoryId !== "home" && SHIPPING_RESOURCES.includes(resource)) {
              const room = Math.max(0, STOCKPILE_LIMIT - (inventory[resource] || 0));
              if (placement.type === "factory" && room < amount) storageBlocked = true;
              deliverable = Math.min(amount, room);
            }
            outputAmounts[resource] = deliverable;
          }
          if (storageBlocked || (Object.values(desired).some(amount => amount > 0) && Object.values(outputAmounts).every(amount => amount === 0))) {
            status = "storage-full"; reason = "Local storage cannot accept this facility's output.";
          } else {
            const requiredInputs = Object.fromEntries(Object.entries(definition.inputs || {}).map(([resource, rate]) => [resource, Math.ceil(rate * level * staffing)]));
            const missing = Object.entries(requiredInputs).filter(([resource, amount]) => (inventory[resource] || 0) < amount);
            if (missing.length) {
              status = "shortage"; reason = "Needs " + missing.map(([resource, amount]) => amount + " " + resource).join(", ") + ".";
            } else {
              for (const [resource, amount] of Object.entries(requiredInputs)) {
                inventory[resource] = Math.max(0, (inventory[resource] || 0) - amount);
                lastInputs[resource] = amount;
                if (territoryId === "home") inputs[resource] += amount;
                else region(territoryId).consumption[resource] += amount;
              }
              for (const [resource, amount] of Object.entries(outputAmounts)) {
                if (amount <= 0) continue;
                lastOutputs[resource] = amount;
                if (territoryId === "home") {
                  production[resource] += amount;
                  if (RESOURCE_KEYS.includes(resource)) inventory[resource] = Math.min(RESOURCE_LIMIT, (inventory[resource] || 0) + amount);
                } else if (SHIPPING_RESOURCES.includes(resource)) {
                  inventory[resource] = Math.min(STOCKPILE_LIMIT, (inventory[resource] || 0) + amount);
                  region(territoryId).production[resource] += amount;
                } else {
                  production[resource] += amount;
                  region(territoryId).production[resource] += amount;
                }
              }
              status = "operating";
              reason = passive ? "Housing capacity is available without a dedicated worker."
                : active + "/" + capacity + " workers active; facility production recorded.";
            }
          }
        }
      }
      if (commit) {
        ledger.lastTurn = state.turn; ledger.status = status; ledger.reason = reason.slice(0, 160);
        ledger.assignedWorkers = assigned; ledger.activeWorkers = active; ledger.staffingPercent = Math.round(staffing * 100);
        ledger.lastInputs = lastInputs; ledger.lastOutputs = lastOutputs;
        for (const key of FACILITY_LEDGER_INPUT_KEYS) ledger.totalInputs[key] = safeInt(ledger.totalInputs[key] + lastInputs[key]);
        for (const key of FACILITY_LEDGER_OUTPUT_KEYS) ledger.totalOutputs[key] = safeInt(ledger.totalOutputs[key] + lastOutputs[key]);
        placement.ledger = ledger;
      }
      facilities.push({ facilityId, type: placement.type, territoryId, level, operational: placement.operational !== false,
        priority: Number.isInteger(placement.priority) ? placement.priority : 1, assigned, active, capacity,
        bonusPercent: summary?.bonusPercent || 0, status, reason, plannedInputs: lastInputs, plannedOutputs: lastOutputs,
        ledger: copy(commit ? ledger : placement.ledger || createFacilityLedger()) });
    }
    return { production, inputs, regional, facilities };
  }
  function assignCitizenEmployment(state, citizenId, facilityId) {
    if (!state || state.status !== "playing") throw new Error("Workplace assignments are unavailable after a campaign ends.");
    const citizen = findPassengerCitizen(state, citizenId);
    if (!citizen) throw new Error("That resident could not be found.");
    const placement = (state.world?.placedBuildings || []).find(item => facilityIdForPlacement(item) === facilityId);
    if (!placement) throw new Error("Choose a placed facility in the world.");
    const territoryId = placement.territoryId || "home", territory = (state.world?.territories || []).find(item => item.id === territoryId);
    if (!territory || territory.owner !== "player" || (citizen.territoryId || "home") !== territoryId) throw new Error("Residents can only work at facilities on their own player-controlled island.");
    if (citizenInTransit(state, citizen.id)) throw new Error(citizen.name + " is aboard a passenger ferry.");
    if (citizen.employment?.facilityId === facilityId) return citizen;
    if (citizen.destination && !citizen.employment) throw new Error(citizen.name + " is already travelling to a waypoint.");
    const assigned = employmentResidents(state).filter(item => item.id !== citizen.id && item.employment?.facilityId === facilityId).length;
    if (assigned >= JOBS_PER_LEVEL[placement.type] * (Number.isInteger(placement.level) ? placement.level : 1)) throw new Error("That facility has no open workforce slots.");
    const workPoint = employmentWorkPoint(state, placement), workplace = BUILDINGS[placement.type].name;
    citizen.employment = { facilityId, facilityType: placement.type, territoryId, workPoint, assignedTurn: state.turn };
    citizen.destination = Math.hypot(citizen.location.x - workPoint.x, citizen.location.z - workPoint.z) >= .75 ? workPoint : null;
    citizen.activity = citizen.destination ? "commuting to " + workplace : "working at " + workplace;
    citizen.goal = "contribute to " + workplace;
    citizen.memory = Array.isArray(citizen.memory) ? citizen.memory : [];
    citizen.memory.push({ turn: state.turn, text: "Started work at a " + workplace.toLowerCase() + " in " + territory.name + "." });
    citizen.memory = citizen.memory.slice(-8);
    addEvent(state, citizen.name + " joined the " + workplace.toLowerCase() + " workforce in " + territory.name + ".", "economy");
    return citizen;
  }
  function unassignCitizenEmployment(state, citizenId) {
    if (!state || state.status !== "playing") throw new Error("Workplace assignments are unavailable after a campaign ends.");
    const citizen = findPassengerCitizen(state, citizenId);
    if (!citizen || !citizen.employment) throw new Error("That resident is not assigned to a workplace.");
    const workplace = BUILDINGS[citizen.employment.facilityType]?.name || "facility";
    if (citizen.destination && Math.hypot(citizen.destination.x - citizen.employment.workPoint.x, citizen.destination.z - citizen.employment.workPoint.z) < .15) citizen.destination = null;
    citizen.employment = null;
    citizen.activity = "available for work";
    citizen.goal = "find a workplace";
    citizen.memory = Array.isArray(citizen.memory) ? citizen.memory : [];
    citizen.memory.push({ turn: state.turn, text: "Left the " + workplace.toLowerCase() + " workforce." });
    citizen.memory = citizen.memory.slice(-8);
    addEvent(state, citizen.name + " left a workplace and became available for reassignment.", "economy");
    return citizen;
  }
  function transferRivalFacilitiesToPlayer(state, territoryId) {
    const transferred = (state.world?.rivalFacilities || []).filter(facility => facility.territoryId === territoryId);
    for (const facility of transferred) {
      const level = Number.isInteger(facility.level) ? clamp(facility.level, 1, 3) : 1;
      state.world.placedBuildings.push({ type: facility.type, x: facility.x, z: facility.z, territoryId,
        level, operational: true, priority: 1, ledger: createFacilityLedger() });
      state.buildings[facility.type] = Math.min(10_000, safeInt(state.buildings[facility.type], 0, 10_000) + level);
    }
    state.world.rivalFacilities = (state.world.rivalFacilities || []).filter(facility => facility.territoryId !== territoryId);
    return transferred.length;
  }
  function clearEmploymentForTerritory(state, territoryId) {
    for (const citizen of employmentResidents(state)) {
      if (citizen.employment?.territoryId !== territoryId) continue;
      if (citizen.destination && Math.hypot(citizen.destination.x - citizen.employment.workPoint.x, citizen.destination.z - citizen.employment.workPoint.z) < .15) citizen.destination = null;
      citizen.employment = null;
      citizen.activity = "seeking work";
      citizen.goal = "find a workplace";
    }
  }
  function normalizeEmploymentAssignments(state) {
    const placements = new Map((state.world?.placedBuildings || []).map(item => [facilityIdForPlacement(item), item]));
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item])), counts = new Map();
    for (const citizen of employmentResidents(state)) {
      if (citizen.employment === undefined) citizen.employment = null;
      const employment = citizen.employment;
      if (employment === null) continue;
      if (!employment || typeof employment !== "object" || Array.isArray(employment) || typeof employment.facilityId !== "string" ||
          typeof employment.facilityType !== "string" || typeof employment.territoryId !== "string" || !employment.workPoint ||
          !Number.isFinite(employment.workPoint.x) || !Number.isFinite(employment.workPoint.z) ||
          !Number.isInteger(employment.assignedTurn) || employment.assignedTurn < 1 || employment.assignedTurn > state.turn) throw new Error("Employment assignment data is invalid.");
      const placement = placements.get(employment.facilityId), territory = territories.get(employment.territoryId);
      if (!placement || !territory) throw new Error("Employment assignment references a missing facility or island.");
      if (territory.owner !== "player" || (citizen.territoryId || "home") !== territory.id) {
        if (citizen.destination && Math.hypot(citizen.destination.x - employment.workPoint.x, citizen.destination.z - employment.workPoint.z) < .15) citizen.destination = null;
        citizen.employment = null;
        citizen.activity = "seeking work";
        citizen.goal = "find a workplace";
        continue;
      }
      if (employment.facilityType !== placement.type || employment.territoryId !== (placement.territoryId || "home") ||
          !validRemoteCitizenPoint(employment.workPoint, territory) ||
          Math.hypot(employment.workPoint.x - placement.x, employment.workPoint.z - placement.z) < 1 ||
          Math.hypot(employment.workPoint.x - placement.x, employment.workPoint.z - placement.z) > 2.6 ||
          (citizen.destination && Math.hypot(citizen.destination.x - employment.workPoint.x, citizen.destination.z - employment.workPoint.z) > .15) ||
          citizenInTransit(state, citizen.id)) throw new Error("Employment assignment does not match its facility or resident.");
      const assigned = (counts.get(employment.facilityId) || 0) + 1;
      if (assigned > JOBS_PER_LEVEL[placement.type] * (Number.isInteger(placement.level) ? placement.level : 1)) throw new Error("Facility workforce exceeds its job capacity.");
      counts.set(employment.facilityId, assigned);
    }
  }
  function workforceFor(buildings) { return Object.entries(JOBS_PER_LEVEL).reduce((sum, [id, jobs]) => sum + safeInt(buildings[id], 0, 10_000) * jobs, 0); }
  function nationalPopulationFor(state) {
    const territories = state.world?.territories;
    if (!Array.isArray(territories)) return safeInt(state.nation?.population, 1, RESOURCE_LIMIT) || 1;
    const onLand = territories.filter(territory => territory?.owner === "player")
      .reduce((sum, territory) => sum + safeInt(territory.population, 0, RESOURCE_LIMIT), 0);
    const atSea = (state.world?.passengerRoutes || []).reduce((sum, route) =>
      sum + safeInt(route?.inTransit?.passengers, 0, RESOURCE_LIMIT), 0);
    return Math.min(RESOURCE_LIMIT, onLand + atSea);
  }
  function syncNationalPopulation(state) {
    for (const territory of state.world?.territories || []) {
      if (Number.isInteger(territory.garrison)) territory.garrison = Math.min(territory.garrison, garrisonCapacity(territory));
    }
    state.nation.population = Math.max(1, Math.min(RESOURCE_LIMIT, nationalPopulationFor(state)));
    return state.nation.population;
  }
  function migrateNationalPopulation(state, sourceSchemaVersion = 0) {
    state.seed = safeInt(state.seed, 1, 0xffffffff) || 1;
    state.world = state.world && typeof state.world === "object" ? state.world : {};
    if (!Array.isArray(state.world.territories)) {
      state.world.territories = createTerritories(state.seed);
      if (Array.isArray(state.world.resourceNodes)) {
        const knownDeposits = new Set(state.world.resourceNodes.map(node => node?.id));
        for (const deposit of createResourceDeposits(state.seed, state.world.territories)) {
          if (deposit.territoryId !== "home" && !knownDeposits.has(deposit.id)) state.world.resourceNodes.push(deposit);
        }
      }
    }
    const home = state.world.territories.find(territory => territory?.id === "home");
    if (home) {
      const nationalPopulation = safeInt(state.nation?.population, home.population || 100, RESOURCE_LIMIT) || 1;
      if (sourceSchemaVersion >= 19) {
        const otherOwnedPopulation = state.world.territories.filter(territory => territory?.id !== "home" && territory?.owner === "player")
          .reduce((sum, territory) => sum + safeInt(territory.population, 0, RESOURCE_LIMIT), 0);
        const passengersAtSea = (state.world.passengerRoutes || []).reduce((sum, route) => sum + safeInt(route?.inTransit?.passengers, 0, RESOURCE_LIMIT), 0);
        home.population = Math.max(1, nationalPopulation - otherOwnedPopulation - passengersAtSea);
      } else home.population = nationalPopulation;
    }
    syncNationalPopulation(state);
  }
  function reducePlayerPopulation(state, amount) {
    let remaining = Math.max(0, Math.floor(amount));
    const territories = (state.world?.territories || []).filter(territory => territory?.owner === "player")
      .sort((a, b) => (a.id === "home" ? -1 : b.id === "home" ? 1 : a.id.localeCompare(b.id)));
    for (const territory of territories) {
      const floor = territory.id === "home" ? 1 : 0;
      const loss = Math.min(remaining, Math.max(0, territory.population - floor));
      territory.population -= loss;
      remaining -= loss;
      if (!remaining) break;
    }
    if (remaining > 0) {
      for (const route of state.world?.passengerRoutes || []) {
        if (!route.inTransit || remaining <= 0) continue;
        const loss = Math.min(remaining, route.inTransit.passengers);
        route.inTransit.passengers -= loss;
        remaining -= loss;
        if (route.inTransit.passengers <= 0) {
          const source = (state.world?.territories || []).find(territory => territory.id === route.sourceId);
          if (source) movePassengerCitizens(state, route, source);
          route.inTransit = null;
        }
      }
    }
    return syncNationalPopulation(state);
  }
  function industrialOutput(resources, buildings, technologies = [], population = RESOURCE_LIMIT, workforceOverride = null, employmentBonusByType = null) {
    const base = productionFor(buildings, technologies, employmentBonusByType);
    const factories = safeInt(buildings.factory, 0, 10_000);
    const workforce = workforceOverride === null ? workforceFor(buildings) : safeInt(workforceOverride, 0, RESOURCE_LIMIT);
    const staffing = workforce > 0 ? Math.min(1, Math.max(0, population) / workforce) : 1;
    for (const key of Object.keys(base)) base[key] = Math.floor(base[key] * staffing);
    const activeFactories = Math.min(Math.floor(factories * staffing), Math.floor(resources.materials / 5), Math.floor(resources.ore / 3), Math.floor(resources.power / 2));
    base.goods = Math.floor(activeFactories * 10 * factorFor("factory", technologies) * (1 + Math.max(0, Math.min(.25, Number(employmentBonusByType?.factory) || 0))));
    const inputs = { materials: activeFactories * 5, ore: activeFactories * 3, power: activeFactories * 2 };
    return { production: base, inputs, activeFactories };
  }
  function districtEffects(state) {
    const counts = { residential: 0, commercial: 0, industrial: 0, agricultural: 0 };
    const regionalGrowth = {}, regionalCounts = {};
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    for (const district of state.world?.placedDistricts || []) {
      if (!district || !Object.hasOwn(counts, district.type)) continue;
      const territoryId = district.territoryId || "home";
      const territory = territories.get(territoryId);
      if (territory?.owner !== "player") continue;
      counts[district.type]++;
      regionalCounts[territoryId] = regionalCounts[territoryId] || { residential: 0, commercial: 0, industrial: 0, agricultural: 0 };
      regionalCounts[territoryId][district.type]++;
      if (district.type === "residential") regionalGrowth[territoryId] = (regionalGrowth[territoryId] || 0) + 1;
    }
    const production = { food: 0, materials: 0, credits: 0 };
    let workforce = 0, employed = 0;
    for (const [territoryId, localCounts] of Object.entries(regionalCounts)) {
      const territory = territories.get(territoryId);
      const required = Object.entries(JOBS_PER_DISTRICT).reduce((sum, [type, jobs]) => sum + localCounts[type] * jobs, 0);
      const civilianPopulation = Math.max(0, territory.population - (territory.garrison || 0) * GARRISON_MANPOWER_PER_UNIT);
      workforce += required;
      employed += Math.min(required, civilianPopulation);
      const staffing = required > 0 ? Math.min(1, civilianPopulation / required) : 1;
      production.food += Math.floor(localCounts.agricultural * 3 * staffing);
      production.materials += Math.floor(localCounts.industrial * 2 * staffing);
      production.credits += Math.floor(localCounts.commercial * 4 * staffing);
    }
    return { counts, production, populationGrowth: regionalGrowth.home || 0, regionalGrowth, workforce, employed };
  }
  function roadEffects(state) {
    const roads = state.world?.placedRoads || [];
    const districts = state.world?.placedDistricts || [];
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    const connected = new Set();
    for (const road of roads) {
      if (!road?.from || !road?.to) continue;
      const territoryId = road.territoryId || "home";
      if (territories.get(territoryId)?.owner !== "player") continue;
      const dx = road.to.x - road.from.x, dz = road.to.z - road.from.z;
      const lengthSq = dx * dx + dz * dz;
      for (let i = 0; i < districts.length; i++) {
        const d = districts[i];
        if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z) || (d.territoryId || "home") !== territoryId) continue;
        const t = Math.max(0, Math.min(1, ((d.x - road.from.x) * dx + (d.z - road.from.z) * dz) / lengthSq));
        const px = road.from.x + t * dx, pz = road.from.z + t * dz;
        if (Math.hypot(d.x - px, d.z - pz) <= (d.radius || 2.6) + 0.8) connected.add(territoryId + ":" + i);
      }
    }
    const count = connected.size;
    return { connectedDistricts: count, logistics: Math.min(5, count), production: { credits: count * 2 } };
  }
  function worldPlacementTerritory(state, territoryId, x, z, margin = 0.75) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error("Placement coordinates are invalid.");
    const territory = (state.world?.territories || []).find(item => item.id === (territoryId || "home"));
    if (!territory || territory.owner !== "player") throw new Error("You must control this island before building there.");
    const limit = territory.id === "home" ? 13.2 : Math.max(1, territory.radius - margin);
    if (Math.hypot(x - territory.x, z - territory.z) > limit) throw new Error("That position is outside your buildable territory.");
    return territory;
  }
  function placeWorldBuilding(state, type, placement) {
    if (!BUILDINGS[type]) throw new Error("Unknown building.");
    const x = Number(placement?.x), z = Number(placement?.z), territoryId = placement?.territoryId || "home";
    const territory = worldPlacementTerritory(state, territoryId, x, z, 0.8);
    const occupied = (state.world.placedBuildings || []).some(item =>
      (item.territoryId || "home") === territory.id && Math.hypot(item.x - x, item.z - z) < 1.25
    );
    if (occupied) throw new Error("Choose a clear building site.");
    build(state, type);
    state.world.placedBuildings.push({ type, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), territoryId: territory.id, level: 1, operational: true, priority: 1, ledger: createFacilityLedger() });
    territory.development = Math.min(100, territory.development + 1);
    return state.world.placedBuildings[state.world.placedBuildings.length - 1];
  }
  function setFacilityOperational(state, facilityId, operational) {
    if (!state || state.status !== "playing") throw new Error("Facility operations are unavailable after a campaign ends.");
    if (typeof operational !== "boolean") throw new Error("Facility operating state must be active or paused.");
    const placement = (state.world?.placedBuildings || []).find(item => facilityIdForPlacement(item) === facilityId);
    if (!placement) throw new Error("Placed facility not found.");
    const territory = (state.world?.territories || []).find(item => item.id === (placement.territoryId || "home"));
    if (!territory || territory.owner !== "player") throw new Error("Only the nation controlling this island can manage the facility.");
    if ((placement.operational !== false) === operational) throw new Error(operational ? "This facility is already active." : "This facility is already paused.");
    placement.operational = operational;
    addEvent(state, BUILDINGS[placement.type].name + " on " + territory.name + (operational ? " resumed production." : " paused production."), "economy");
    return placement;
  }
  function setFacilityPriority(state, facilityId, priority) {
    if (!state || state.status !== "playing") throw new Error("Facility operations are unavailable after a campaign ends.");
    if (!Number.isInteger(priority) || priority < 0 || priority > 2) throw new Error("Facility priority must be low, normal, or high.");
    const placement = (state.world?.placedBuildings || []).find(item => facilityIdForPlacement(item) === facilityId);
    if (!placement) throw new Error("Placed facility not found.");
    const territory = (state.world?.territories || []).find(item => item.id === (placement.territoryId || "home"));
    if (!territory || territory.owner !== "player") throw new Error("Only the nation controlling this island can manage the facility.");
    if ((Number.isInteger(placement.priority) ? placement.priority : 1) === priority) throw new Error("This facility already uses that production priority.");
    placement.priority = priority;
    addEvent(state, BUILDINGS[placement.type].name + " on " + territory.name + " production priority set to " + ["low", "normal", "high"][priority] + ".", "economy");
    return placement;
  }
  function placeWorldDistrict(state, type, placement) {
    if (!["residential", "commercial", "industrial", "agricultural"].includes(type)) throw new Error("District type is invalid.");
    const x = Number(placement?.x), z = Number(placement?.z), radius = Number(placement?.radius ?? 2.6), territoryId = placement?.territoryId || "home";
    const territory = worldPlacementTerritory(state, territoryId, x, z, 0.75);
    if (!Number.isFinite(radius) || radius < 1.5 || radius > 3.5) throw new Error("District radius is invalid.");
    if (territory.id === "home" && (Math.abs(x) > 10.5 || Math.abs(z) > 10.5)) throw new Error("Districts must be placed farther inside the island.");
    if (territory.id !== "home" && Math.hypot(x - territory.x, z - territory.z) > territory.radius - radius - 0.2) throw new Error("The district is too close to the island shore.");
    if (state.world.placedDistricts.length >= 1000) throw new Error("Your nation has reached its district limit.");
    if (state.resources.materials < 20 || state.resources.credits < 30) throw new Error("A district requires 20 materials and 30 credits.");
    state.resources.materials -= 20;
    state.resources.credits -= 30;
    const district = { type, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), radius, territoryId: territory.id };
    state.world.placedDistricts.push(district);
    territory.development = Math.min(100, territory.development + 1);
    addEvent(state, "Established a " + type + " district in " + territory.name + ".", "economy");
    return district;
  }
  function placeWorldRoad(state, from, to, territoryId = "home") {
    const territory = worldPlacementTerritory(state, territoryId, Number(from?.x), Number(from?.z), 0.35);
    worldPlacementTerritory(state, territory.id, Number(to?.x), Number(to?.z), 0.35);
    const length = Math.hypot(Number(to.x) - Number(from.x), Number(to.z) - Number(from.z));
    if (length < 1 || length > territory.radius * 2) throw new Error("Road length is invalid for this island.");
    if (state.world.placedRoads.length >= 10000) throw new Error("Your road network has reached its construction limit.");
    if (state.resources.materials < 8 || state.resources.credits < 12) throw new Error("A road segment requires 8 materials and 12 credits.");
    state.resources.materials -= 8;
    state.resources.credits -= 12;
    const road = { from: { x: Number(Number(from.x).toFixed(2)), z: Number(Number(from.z).toFixed(2)) },
      to: { x: Number(Number(to.x).toFixed(2)), z: Number(Number(to.z).toFixed(2)) }, territoryId: territory.id };
    state.world.placedRoads.push(road);
    territory.development = Math.min(100, territory.development + 1);
    addEvent(state, "Extended the road network on " + territory.name + ".", "economy");
    return road;
  }
  function resourceSiteEffects(state, consume = false) {
    const output = { food: 0, materials: 0, ore: 0, science: 0, power: 0 };
    const territories = new Map((state.world?.territories || []).map(territory => [territory.id, territory]));
    for (const node of state.world && Array.isArray(state.world.resourceNodes) ? state.world.resourceNodes : []) {
      if (!node || node.operational !== true || node.depleted === true || node.quantity <= 0) continue;
      const yields = RESOURCE_SITE_OUTPUT[node.resource];
      if (!yields) continue;
      const [resource, rate] = Object.entries(yields)[0];
      const territory = territories.get(node.territoryId || "home");
      if (!territory) continue;
      let amount = Math.min(rate, node.quantity);
      if (territory.id !== "home") {
        if (territory.owner !== "player" || !consume) continue;
        const stored = territory.stockpile?.[resource] || 0;
        amount = Math.min(amount, STOCKPILE_LIMIT - stored);
        if (amount <= 0) continue;
        territory.stockpile[resource] = stored + amount;
      } else {
        output[resource] += amount;
      }
      if (consume) {
        node.quantity -= amount;
        if (node.quantity === 0) node.depleted = true;
      }
    }
    return output;
  }
  function shippingRouteCapacity(source, destination) {
    if (!source || !destination) return 0;
    return Math.min(30, 10 + Math.max(0, source.harborLevel - 1) * 5 + Math.max(0, destination.harborLevel - 1) * 5);
  }
  function upgradeHarbor(state, territoryId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const territory = (state.world?.territories || []).find(item => item.id === territoryId);
    if (!territory || territory.owner !== "player") throw new Error("You must control this island before developing its harbor.");
    if (territory.id === "home") throw new Error("The national harbor is already operational; develop an outer-island harbor instead.");
    if (territory.harborLevel >= 3) throw new Error("This harbor is already at its maximum level.");
    const nextLevel = territory.harborLevel + 1;
    const cost = { materials: 30 + nextLevel * 10, credits: 45 + nextLevel * 20 };
    if (state.resources.materials < cost.materials || state.resources.credits < cost.credits) {
      throw new Error("Harbor development requires " + cost.materials + " materials and " + cost.credits + " credits.");
    }
    state.resources.materials -= cost.materials;
    state.resources.credits -= cost.credits;
    territory.harborLevel = nextLevel;
    for (const route of state.world.shippingRoutes || []) {
      if (route.sourceId === territory.id || route.destinationId === territory.id) {
        const source = state.world.territories.find(item => item.id === route.sourceId);
        const destination = state.world.territories.find(item => item.id === route.destinationId);
        route.capacity = shippingRouteCapacity(source, destination);
      }
    }
    addEvent(state, territory.name + " harbor expanded to level " + nextLevel + ".", "economy");
    return territory;
  }
  function recruitGarrison(state, territoryId, units = 1) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const territory = (state.world?.territories || []).find(item => item.id === territoryId);
    if (!territory) throw new Error("Territory not found.");
    if (territory.owner !== "player") throw new Error("You can only recruit forces on territory you control.");
    if (!Number.isInteger(units) || units < 1 || units > 5) throw new Error("Recruit between one and five garrison units.");
    if (territory.garrison + units > garrisonCapacity(territory)) {
      throw new Error("Local manpower supports " + garrisonCapacity(territory) + " garrison units on this island.");
    }
    for (const [resource, amount] of Object.entries(GARRISON_RECRUIT_COST)) {
      const required = amount * units;
      if ((state.resources[resource] || 0) < required) throw new Error("Recruitment requires " + required + " " + resource + ".");
    }
    for (const [resource, amount] of Object.entries(GARRISON_RECRUIT_COST)) state.resources[resource] -= amount * units;
    territory.garrison += units;
    addEvent(state, units + " garrison unit" + (units === 1 ? "" : "s") + " mobilized on " + territory.name + ". Each unit reserves ten local residents and costs one credit per turn.", "milestone");
    return territory;
  }
  function buildFortification(state, territoryId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const territory = (state.world?.territories || []).find(item => item.id === territoryId);
    if (!territory) throw new Error("Territory not found.");
    if (territory.owner !== "player") throw new Error("You can only fortify territory you control.");
    const nextLevel = territory.fortificationLevel + 1;
    const cost = fortificationCost(nextLevel);
    if (!cost) throw new Error("This island's fortifications are already at maximum level.");
    if (state.resources.materials < cost.materials || state.resources.credits < cost.credits) {
      throw new Error("Fortification level " + nextLevel + " requires " + cost.materials + " materials and " + cost.credits + " credits.");
    }
    state.resources.materials -= cost.materials;
    state.resources.credits -= cost.credits;
    territory.fortificationLevel = nextLevel;
    territory.development = Math.min(100, territory.development + 1);
    addEvent(state, territory.name + " completed fortification level " + nextLevel + ".", "milestone");
    return territory;
  }
  function developRivalMilitary(state) {
    const summary = { garrisonsRecruited: 0, fortificationsBuilt: 0, upkeepPaid: 0 };
    for (const rival of Object.values(state.rivals || {})) {
      const owned = (state.world?.territories || []).filter(territory => territory.owner === rival.id);
      if (!owned.length) continue;
      const currentUnits = owned.reduce((sum, territory) => sum + (territory.garrison || 0), 0);
      const upkeep = currentUnits * MILITARY_UPKEEP_PER_UNIT;
      const paid = Math.min(rival.resources.credits, upkeep);
      rival.resources.credits -= paid;
      summary.upkeepPaid += paid;
      if (paid < upkeep) rival.stability = Math.max(0, rival.stability - 1);
      const conflict = (state.diplomacy.conflicts || []).find(item => item.rivalId === rival.id && item.status === "active");
      if (!conflict && rival.relation > -35) continue;
      const target = conflict?.targetTerritoryId
        ? owned.find(territory => territory.id === conflict.targetTerritoryId)
        : owned.slice().sort((a, b) => b.development - a.development || b.population - a.population || a.id.localeCompare(b.id))[0];
      if (!target) continue;
      const fortificationLimit = conflict ? 2 : 1;
      const nextLevel = target.fortificationLevel + 1;
      const fortCost = fortificationCost(nextLevel);
      if (target.fortificationLevel < fortificationLimit && fortCost &&
          rival.resources.materials >= fortCost.materials && rival.resources.credits >= fortCost.credits) {
        rival.resources.materials -= fortCost.materials;
        rival.resources.credits -= fortCost.credits;
        target.fortificationLevel = nextLevel;
        summary.fortificationsBuilt++;
        rememberRival(rival, state.turn, "defensive-fortification", "Fortified " + target.name + " against a territorial threat");
        addEvent(state, rival.name + " reinforced " + target.name + " with fortification level " + nextLevel + ".", "conflict");
      } else if (target.garrison < garrisonCapacity(target) &&
          rival.resources.materials >= GARRISON_RECRUIT_COST.materials &&
          rival.resources.ore >= GARRISON_RECRUIT_COST.ore &&
          rival.resources.credits >= GARRISON_RECRUIT_COST.credits) {
        rival.resources.materials -= GARRISON_RECRUIT_COST.materials;
        rival.resources.ore -= GARRISON_RECRUIT_COST.ore;
        rival.resources.credits -= GARRISON_RECRUIT_COST.credits;
        target.garrison++;
        summary.garrisonsRecruited++;
        rememberRival(rival, state.turn, "garrison-recruitment", "Mobilized a garrison on " + target.name);
        addEvent(state, rival.name + " mobilized additional defenders on " + target.name + ".", "conflict");
      }
    }
    return summary;
  }
  const COUNTERATTACK_WINDOW = 6;
  const COUNTERATTACK_COST = Object.freeze({ credits: 40, power: 10 });
  function planRivalCounterattacks(state) {
    const summary = { launched: 0, expired: 0 };
    const territories = state.world?.territories || [];
    for (const rival of Object.values(state.rivals || {}).sort((a, b) => a.id.localeCompare(b.id))) {
      if ((state.diplomacy.conflicts || []).some(conflict => conflict.rivalId === rival.id && conflict.status === "active")) continue;
      const candidates = territories.filter(territory =>
        territory.owner === "player" && territory.lastLostOwnerId === rival.id &&
        territory.counterattackStatus === "available" && territory.counterattackForce > 0
      ).sort((a, b) => territoryDefenseStrength(a) - territoryDefenseStrength(b) ||
        (b.lastLostTurn || 0) - (a.lastLostTurn || 0) || a.id.localeCompare(b.id));
      for (const target of candidates) {
        const age = state.turn - target.lastLostTurn;
        if (age > COUNTERATTACK_WINDOW) {
          target.counterattackStatus = "expired";
          target.counterattackForce = 0;
          summary.expired++;
          continue;
        }
        if (age < 1 || rival.relation > -50 || rival.stability < 30) continue;
        if (state.diplomacy.treaties.some(treaty =>
          treaty.rivalId === rival.id && treaty.status === "active" &&
          ["alliance", "non-aggression"].includes(treaty.kind)
        )) continue;
        if (rival.resources.credits < COUNTERATTACK_COST.credits || rival.resources.power < COUNTERATTACK_COST.power) continue;
        const force = Math.min(6, target.counterattackForce);
        const attackStrength = rival.resources.power + (rival.buildings.power || 0) * 12 +
          (rival.technologies || []).length * 5 + force * 8;
        if (attackStrength < Math.max(12, territoryDefenseStrength(target) * 0.4)) continue;
        rival.resources.credits -= COUNTERATTACK_COST.credits;
        rival.resources.power -= COUNTERATTACK_COST.power;
        target.counterattackForce = 0;
        target.counterattackStatus = "active";
        const conflict = {
          rivalId: rival.id, status: "active", startedTurn: state.turn,
          playerScore: 0, rivalScore: 0, targetTerritoryId: target.id,
          initiator: "rival", assaultGarrison: force
        };
        state.diplomacy.conflicts.push(conflict);
        rival.stance = "Retaking lost territory";
        rival.activity = "Launched a counterattack to retake " + target.name;
        rememberRival(rival, state.turn, "territorial-counterattack", "Launched a counterattack for " + target.name);
        addEvent(state, rival.name + " launched a counterattack to retake " + target.name + ". Defend the island or negotiate peace.", "conflict");
        summary.launched++;
        break;
      }
    }
    return summary;
  }
  function createShippingRoute(state, sourceId, destinationId, resource) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const territories = state.world?.territories || [];
    const source = territories.find(item => item.id === sourceId);
    const destination = territories.find(item => item.id === destinationId);
    if (!source || !destination || source.id === destination.id || source.id === "home") {
      throw new Error("Choose a claimed outer island and a different destination.");
    }
    if (source.owner !== "player" || destination.owner !== "player") throw new Error("Both shipping ports must be under your control.");
    if (source.harborLevel < 1 || destination.harborLevel < 1) throw new Error("Build a harbor at both ends before opening a shipping route.");
    if (!SHIPPING_RESOURCES.includes(resource)) throw new Error("This resource cannot be shipped.");
    const routes = state.world.shippingRoutes || (state.world.shippingRoutes = []);
    if (routes.length >= 50) throw new Error("Your shipping network has reached its 50-route limit.");
    if (routes.some(route => route.sourceId === source.id && route.destinationId === destination.id && route.resource === resource)) {
      throw new Error("This shipping route already exists.");
    }
    const cost = { materials: 20, credits: 35 };
    if (state.resources.materials < cost.materials || state.resources.credits < cost.credits) {
      throw new Error("Opening a shipping route requires 20 materials and 35 credits.");
    }
    state.resources.materials -= cost.materials;
    state.resources.credits -= cost.credits;
    const distance = Math.hypot(destination.x - source.x, destination.z - source.z);
    const travelTurns = clamp(Math.ceil(distance / 18) - (hasTech(state, "logistics") ? 1 : 0), 1, 5);
    const route = {
      id: "shipping-" + state.turn + "-" + (routes.length + 1),
      ownerId: "player", sourceId: source.id, destinationId: destination.id, resource,
      capacity: shippingRouteCapacity(source, destination), travelTurns,
      status: "active", inTransit: null, createdTurn: state.turn,
      loadedTotal: 0, deliveredTotal: 0, lastLoadedTurn: null, lastDeliveredTurn: null
    };
    routes.push(route);
    addEvent(state, "Opened a " + resource + " shipping route from " + source.name + " to " + destination.name + ".", "economy");
    return route;
  }
  function hasActiveTradeAgreement(state, rivalId) {
    if (!Object.hasOwn(state.rivals || {}, rivalId)) return false;
    return (state.diplomacy?.treaties || []).some(treaty =>
      treaty.rivalId === rivalId && treaty.kind === "trade" && treaty.status === "active"
    ) && !(state.diplomacy?.conflicts || []).some(conflict =>
      conflict.rivalId === rivalId && conflict.status === "active"
    );
  }
  function internationalTradeEndpointsValid(state, route, source, destination) {
    const partnerId = route.partnerId;
    const partner = state.rivals?.[partnerId];
    return route.ownerId === "player" && !!partner &&
      ((source.owner === "player" && destination.owner === partnerId) ||
       (source.owner === partnerId && destination.owner === "player")) &&
      hasActiveTradeAgreement(state, partnerId);
  }
  function createInternationalTradeRoute(state, rivalId, sourceId, destinationId, resource, tariffPercent = 10) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const rival = state.rivals[rivalId];
    if (!Object.hasOwn(state.rivals || {}, rivalId) || !rival) throw new Error("Choose a valid trading nation.");
    if (!hasActiveTradeAgreement(state, rivalId)) throw new Error("An active trade agreement is required for port access.");
    const territories = state.world?.territories || [];
    const source = territories.find(item => item.id === sourceId);
    const destination = territories.find(item => item.id === destinationId);
    if (!source || !destination || source.id === destination.id ||
        !((source.owner === "player" && destination.owner === rivalId) ||
          (source.owner === rivalId && destination.owner === "player"))) {
      throw new Error("Choose one player port and one port controlled by " + rival.name + ".");
    }
    if (source.harborLevel < 1 || destination.harborLevel < 1) throw new Error("Both nations need an operational harbor at each end.");
    if (!INTERNATIONAL_TRADE_RESOURCES.includes(resource)) throw new Error("This resource is not available for international trade.");
    if (!INTERNATIONAL_TRADE_TARIFFS.includes(tariffPercent)) throw new Error("Choose a tariff of 0%, 5%, 10%, 15% or 20%.");
    const routes = state.world.shippingRoutes || (state.world.shippingRoutes = []);
    if (routes.length >= 50) throw new Error("Your shipping network has reached its 50-route limit.");
    if (routes.some(route => route.partnerId === rivalId && route.sourceId === source.id &&
        route.destinationId === destination.id && route.resource === resource)) {
      throw new Error("This international trade route already exists.");
    }
    const cost = { materials: 20, credits: 35 };
    if (state.resources.materials < cost.materials || state.resources.credits < cost.credits) {
      throw new Error("Opening an international route requires 20 materials and 35 credits.");
    }
    const marketPrice = state.market.prices[resource];
    const unitPrice = Math.max(1, Math.ceil(marketPrice * (100 + tariffPercent) / 100));
    state.resources.materials -= cost.materials;
    state.resources.credits -= cost.credits;
    const distance = Math.hypot(destination.x - source.x, destination.z - source.z);
    const travelTurns = clamp(Math.ceil(distance / 18) - (hasTech(state, "logistics") ? 1 : 0), 1, 5);
    const route = {
      id: "international-" + state.turn + "-" + (routes.length + 1),
      ownerId: "player", partnerId: rivalId, sourceId: source.id, destinationId: destination.id,
      resource, tariffPercent, unitPrice, capacity: shippingRouteCapacity(source, destination), travelTurns,
      status: "active", inTransit: null, createdTurn: state.turn,
      loadedTotal: 0, deliveredTotal: 0, lastLoadedTurn: null, lastDeliveredTurn: null
    };
    routes.push(route);
    addEvent(state, "Opened an international " + resource + " route with " + rival.name +
      " at a " + tariffPercent + "% tariff (" + unitPrice + " credits per unit).", "trade");
    rememberRival(rival, state.turn, "trade-route", "Opened a " + resource + " maritime trade route with a " + tariffPercent + "% tariff");
    return route;
  }
  function shippingEffects(state) {
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    const active = (state.world?.shippingRoutes || []).filter(route => {
      const source = territories.get(route.sourceId), destination = territories.get(route.destinationId);
      return (route.ownerId || "player") === "player" && route.status === "active" &&
        source?.harborLevel > 0 && destination?.harborLevel > 0 &&
        (route.partnerId
          ? internationalTradeEndpointsValid(state, route, source, destination)
          : source?.owner === "player" && destination?.owner === "player");
    });
    return {
      activeRoutes: active.length,
      cargoInTransit: active.reduce((sum, route) => sum + (route.inTransit?.amount || 0), 0),
      upkeep: active.length * (hasTech(state, "logistics") ? 1 : 2),
      deliveredTotal: active.reduce((sum, route) => sum + route.deliveredTotal, 0)
    };
  }
  function processShippingRoutes(state) {
    const production = Object.fromEntries(SHIPPING_RESOURCES.map(resource => [resource, 0]));
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    const available = new Map([...territories].map(([id, territory]) => [id, { ...(territory.stockpile || createStockpile()) }]));
    const active = [], deliveredThisTurn = new Set();
    let playerActiveRoutes = 0, rivalActiveRoutes = 0;
    for (const route of state.world.shippingRoutes || []) {
      const ownerId = route.ownerId || "player";
      const source = territories.get(route.sourceId), destination = territories.get(route.destinationId);
      const rival = route.partnerId ? null : (ownerId === "player" ? null : state.rivals[ownerId]);
      const international = !!route.partnerId;
      const endpointsValid = international
        ? source && destination && internationalTradeEndpointsValid(state, route, source, destination)
        : source && destination && source.owner === ownerId && destination.owner === ownerId;
      if (!source || !destination || !rival && ownerId !== "player" ||
          !endpointsValid || source.harborLevel < 1 || destination.harborLevel < 1) {
        route.status = "paused";
        continue;
      }
      if (rival) {
        const upkeep = rival.technologies.includes("logistics") ? 1 : 2;
        if (rival.resources.credits < upkeep) {
          route.status = "paused";
          continue;
        }
        rival.resources.credits -= upkeep;
        rivalActiveRoutes++;
      } else {
        playerActiveRoutes++;
      }
      route.status = "active";
      route.capacity = shippingRouteCapacity(source, destination);
      active.push(route);
      if (!route.inTransit) continue;
      route.inTransit.remainingTurns = Math.max(0, route.inTransit.remainingTurns - 1);
      if (route.inTransit.remainingTurns > 0) continue;
      const amount = route.inTransit.amount;
      let delivered = amount, waiting = 0;
      if (international) {
        const partner = state.rivals[route.partnerId];
        const seller = source.owner === "player" ? state.resources : state.rivals[source.owner].resources;
        const buyer = destination.owner === "player" ? state.resources : state.rivals[destination.owner].resources;
        const destinationIsHome = destination.owner === "player" && destination.id === "home";
        const stored = destination.owner === "player"
          ? (destinationIsHome ? state.resources[route.resource] : destination.stockpile[route.resource] || 0)
          : buyer[route.resource] || 0;
        const room = destination.owner === "player" && !destinationIsHome
          ? STOCKPILE_LIMIT - stored
          : RESOURCE_LIMIT - stored;
        const affordable = Math.floor(buyer.credits / route.unitPrice);
        delivered = Math.min(amount, Math.max(0, room), Math.max(0, affordable));
        const payment = delivered * route.unitPrice;
        if (delivered > 0) {
          buyer.credits -= payment;
          seller.credits = clamp(seller.credits + payment, 0, RESOURCE_LIMIT);
          if (destination.owner === "player") {
            if (destinationIsHome) state.resources[route.resource] = stored + delivered;
            else destination.stockpile[route.resource] = stored + delivered;
          } else {
            buyer[route.resource] = stored + delivered;
          }
          const relationDelta = route.tariffPercent === 0 ? 1 : route.tariffPercent >= 15 ? -1 : 0;
          if (relationDelta) {
            partner.relation = clamp(partner.relation + relationDelta, -100, 100);
            rememberRival(partner, state.turn, "tariff", "A " + route.tariffPercent + "% trade tariff affected bilateral relations", relationDelta);
          }
          campaignProgress(state, "tradeVolume", delivered);
          updateObjectives(state);
          addEvent(state, "International convoy delivered " + delivered + " " + route.resource +
            " to " + partner.name + " for " + payment + " credits (" + route.tariffPercent + "% tariff).", "trade");
        }
        waiting = amount - delivered;
      } else if (ownerId === "player" && destination.id === "home") {
        production[route.resource] += amount;
      } else if (rival) {
        const stored = rival.resources[route.resource] || 0;
        delivered = Math.min(amount, RESOURCE_LIMIT - stored);
        rival.resources[route.resource] = stored + delivered;
        waiting = amount - delivered;
      } else {
        const stored = destination.stockpile[route.resource] || 0;
        delivered = Math.min(amount, STOCKPILE_LIMIT - stored);
        destination.stockpile[route.resource] = stored + delivered;
        waiting = amount - delivered;
      }
      route.deliveredTotal += delivered;
      if (delivered > 0) route.lastDeliveredTurn = state.turn;
      route.inTransit = waiting > 0 ? { amount: waiting, remainingTurns: 1 } : null;
      deliveredThisTurn.add(route.id);
      if (!international && delivered > 0) {
        const carrier = rival ? rival.name + "'s convoy" : "A convoy";
        addEvent(state, carrier + " delivered " + delivered + " " + route.resource + " from " + source.name + " to " + destination.name + ".", "economy");
      }
    }
    for (const route of active) {
      if (route.inTransit || deliveredThisTurn.has(route.id)) continue;
      const source = territories.get(route.sourceId);
      const stock = source.owner === "player" && source.id === "home" ? state.resources : available.get(route.sourceId);
      const amount = Math.min(route.capacity, stock?.[route.resource] || 0);
      if (amount <= 0) continue;
      stock[route.resource] -= amount;
      if (stock !== state.resources) source.stockpile[route.resource] = Math.max(0, source.stockpile[route.resource] - amount);
      route.inTransit = { amount, remainingTurns: route.travelTurns };
      route.loadedTotal += amount;
      route.lastLoadedTurn = state.turn;
    }
    return {
      production, activeRoutes: playerActiveRoutes, rivalActiveRoutes,
      upkeep: playerActiveRoutes * (hasTech(state, "logistics") ? 1 : 2)
    };
  }
  function passengerRouteCapacity(source, destination) {
    const level = Math.min(safeInt(source?.harborLevel, 0, 3), safeInt(destination?.harborLevel, 0, 3));
    return level > 0 ? Math.min(24, 6 + level * 6) : 0;
  }
  function findPassengerCitizen(state, citizenId) {
    return (state.citizens || []).find(citizen => citizen.id === citizenId) ||
      (state.world?.remoteCitizens || []).find(citizen => citizen.id === citizenId) || null;
  }
  function passengerCitizenIdsInTransit(state) {
    return new Set((state.world?.passengerRoutes || []).flatMap(route => route.inTransit?.citizenIds || []));
  }
  function citizenInTransit(state, citizenId) { return passengerCitizenIdsInTransit(state).has(citizenId); }
  function movePassengerCitizens(state, route, target) {
    const ids = route.inTransit?.citizenIds || [];
    ids.forEach((citizenId, index) => {
      const citizen = findPassengerCitizen(state, citizenId);
      if (!citizen) return;
      citizen.territoryId = target.id;
      citizen.location = remoteCitizenSpawnLocation(target, index);
      citizen.destination = null;
      citizen.activity = "arrived by passenger ferry";
      citizen.goal = "settle in " + target.name;
      citizen.memory = Array.isArray(citizen.memory) ? citizen.memory : [];
      citizen.memory.push({ turn: state.turn, text: "Travelled by passenger ferry from " + (state.world.territories.find(item => item.id === route.sourceId)?.name || route.sourceId) + " to " + target.name + "." });
      citizen.memory = citizen.memory.slice(-8);
    });
  }
  function createPassengerRoute(state, sourceId, destinationId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const territories = state.world?.territories || [];
    const source = territories.find(item => item.id === sourceId);
    const destination = territories.find(item => item.id === destinationId);
    if (!source || !destination || source.id === destination.id) throw new Error("Choose two different island ports.");
    if (source.owner !== "player" || destination.owner !== "player") throw new Error("Passenger ferries can only connect islands you control.");
    if (source.harborLevel < 1 || destination.harborLevel < 1) throw new Error("Build an operational harbor at both ends before opening a ferry route.");
    const routes = state.world.passengerRoutes || (state.world.passengerRoutes = []);
    if (routes.length >= PASSENGER_ROUTE_LIMIT) throw new Error("Your passenger network has reached its 30-route limit.");
    if (routes.some(route => route.sourceId === source.id && route.destinationId === destination.id)) throw new Error("This passenger ferry route already exists.");
    if (state.resources.materials < PASSENGER_ROUTE_COST.materials || state.resources.credits < PASSENGER_ROUTE_COST.credits) {
      throw new Error("Opening a passenger ferry requires 30 materials and 45 credits.");
    }
    state.resources.materials -= PASSENGER_ROUTE_COST.materials;
    state.resources.credits -= PASSENGER_ROUTE_COST.credits;
    const distance = Math.hypot(destination.x - source.x, destination.z - source.z);
    const travelTurns = clamp(Math.ceil(distance / 18) - (hasTech(state, "logistics") ? 1 : 0), 1, 5);
    const route = {
      id: "ferry-" + state.turn + "-" + (routes.length + 1), sourceId: source.id, destinationId: destination.id,
      capacity: passengerRouteCapacity(source, destination), travelTurns, status: "active", inTransit: null,
      createdTurn: state.turn, loadedTotal: 0, deliveredTotal: 0, lastLoadedTurn: null, lastDeliveredTurn: null
    };
    routes.push(route);
    addEvent(state, "Opened a passenger ferry from " + source.name + " to " + destination.name + ".", "economy");
    return route;
  }
  function passengerRouteEffects(state) {
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    const routes = state.world?.passengerRoutes || [];
    const active = routes.filter(route => {
      const source = territories.get(route.sourceId), destination = territories.get(route.destinationId);
      return route.status === "active" && source?.owner === "player" && destination?.owner === "player" &&
        source.harborLevel > 0 && destination.harborLevel > 0;
    });
    return {
      activeRoutes: active.length,
      passengersInTransit: routes.reduce((sum, route) => sum + (route.inTransit?.passengers || 0), 0),
      namedPassengersInTransit: routes.reduce((sum, route) => sum + (route.inTransit?.citizenIds?.length || 0), 0),
      upkeep: active.length * (hasTech(state, "logistics") ? PASSENGER_ROUTE_UPKEEP.logistics : PASSENGER_ROUTE_UPKEEP.standard),
      loadedTotal: routes.reduce((sum, route) => sum + route.loadedTotal, 0),
      deliveredTotal: routes.reduce((sum, route) => sum + route.deliveredTotal, 0)
    };
  }
  function processPassengerRoutes(state) {
    const territories = new Map((state.world?.territories || []).map(item => [item.id, item]));
    const inTransitIds = passengerCitizenIdsInTransit(state);
    let activeRoutes = 0, upkeep = 0, loadedThisTurn = 0, deliveredThisTurn = 0;
    for (const route of state.world?.passengerRoutes || []) {
      const source = territories.get(route.sourceId), destination = territories.get(route.destinationId);
      const endpointsOwned = source?.owner === "player" && destination?.owner === "player" &&
        source.harborLevel > 0 && destination.harborLevel > 0;
      route.status = endpointsOwned ? "active" : "paused";
      if (endpointsOwned) {
        route.capacity = passengerRouteCapacity(source, destination);
        activeRoutes++;
        upkeep += hasTech(state, "logistics") ? PASSENGER_ROUTE_UPKEEP.logistics : PASSENGER_ROUTE_UPKEEP.standard;
      }
      let deliveredOnRoute = false;
      if (route.inTransit) {
        if (!endpointsOwned) {
          if (source?.owner === "player") route.inTransit.returning = true;
          else if (destination?.owner === "player") route.inTransit.returning = false;
        }
        const target = route.inTransit.returning ? source : destination;
        const targetAvailable = target?.owner === "player";
        if (endpointsOwned || targetAvailable) {
          route.inTransit.remainingTurns = Math.max(0, route.inTransit.remainingTurns - 1);
          if (route.inTransit.remainingTurns === 0 && targetAvailable) {
            const passengers = route.inTransit.passengers;
            target.population = Math.min(RESOURCE_LIMIT, target.population + passengers);
            route.deliveredTotal = clamp(route.deliveredTotal + passengers, 0, RESOURCE_LIMIT);
            route.lastDeliveredTurn = state.turn;
            deliveredThisTurn += passengers;
            const namedPassengers = route.inTransit.citizenIds || [];
            movePassengerCitizens(state, route, target);
            addEvent(state, passengers + " residents arrived at " + target.name + " by passenger ferry" +
              (namedPassengers.length ? "; " + namedPassengers.length + " named residents disembarked." : "."), "world");
            route.inTransit = null;
            deliveredOnRoute = true;
            syncNationalPopulation(state);
          }
        }
      }
      if (!endpointsOwned || route.inTransit || deliveredOnRoute) continue;
      const protectedResidents = Math.max(1, (source.garrison || 0) * GARRISON_MANPOWER_PER_UNIT + 1);
      const available = Math.max(0, source.population - protectedResidents);
      const passengers = Math.min(route.capacity, available);
      if (passengers > 0) {
        source.population -= passengers;
        const named = [...(state.citizens || []), ...(state.world?.remoteCitizens || [])].filter(citizen =>
          (citizen.territoryId || "home") === source.id && !citizen.destination && !citizen.employment && !inTransitIds.has(citizen.id)
        ).slice(0, Math.min(passengers, route.capacity));
        const citizenIds = named.map(citizen => citizen.id);
        route.inTransit = { passengers, remainingTurns: route.travelTurns, returning: false, citizenIds };
        for (const citizen of named) { citizen.activity = "aboard passenger ferry"; citizen.goal = "travel to " + destination.name; inTransitIds.add(citizen.id); }
        route.loadedTotal = clamp(route.loadedTotal + passengers, 0, RESOURCE_LIMIT);
        route.lastLoadedTurn = state.turn;
        loadedThisTurn += passengers;
        syncNationalPopulation(state);
        addEvent(state, passengers + " residents boarded a passenger ferry at " + source.name + ".", "world");
      }
    }
    syncNationalPopulation(state);
    return { activeRoutes, upkeep, loadedThisTurn, deliveredThisTurn, passengersInTransit: passengerRouteEffects(state).passengersInTransit, namedPassengersInTransit: passengerRouteEffects(state).namedPassengersInTransit };
  }
  function processRivalResourceSites(state) {
    const territories = new Map((state.world?.territories || []).map(territory => [territory.id, territory]));
    for (const node of state.world?.resourceNodes || []) {
      if (!node || node.operational !== true || node.depleted === true || node.quantity <= 0) continue;
      const territory = territories.get(node.territoryId || "home");
      if (!territory || !Object.hasOwn(state.rivals || {}, territory.owner)) continue;
      const yields = RESOURCE_SITE_OUTPUT[node.resource];
      if (!yields) continue;
      const [resource, rate] = Object.entries(yields)[0];
      if (!SHIPPING_RESOURCES.includes(resource)) continue;
      territory.stockpile = territory.stockpile || createStockpile();
      const stored = territory.stockpile[resource] || 0;
      const amount = Math.min(rate, node.quantity, STOCKPILE_LIMIT - stored);
      if (amount <= 0) continue;
      territory.stockpile[resource] = stored + amount;
      node.quantity -= amount;
      if (node.quantity === 0) node.depleted = true;
    }
  }
  function processRivalFacilities(state) {
    const territories = new Map((state.world?.territories || []).map(territory => [territory.id, territory]));
    const summary = { facilities: 0, operating: 0, shortages: 0, workers: 0, production: {}, byRival: {} };
    for (const territory of territories.values()) {
      const rival = state.rivals?.[territory.owner];
      if (!rival) continue;
      const inventory = territory.stockpile || (territory.stockpile = createStockpile());
      const facilities = (state.world?.rivalFacilities || []).filter(facility => facility.territoryId === territory.id && facility.ownerId === rival.id)
        .sort((a, b) => (b.priority || 1) - (a.priority || 1) || Number(a.type === "factory") - Number(b.type === "factory") || a.id.localeCompare(b.id));
      let workforce = Math.max(0, Math.floor(territory.population / 8) - Math.max(0, territory.garrison || 0) * 2);
      const foodNeed = Math.ceil(rival.population / 12);
      const foodSecure = (rival.resources.food || 0) >= foodNeed || (inventory.food || 0) >= foodNeed;
      const ownerSummary = summary.byRival[rival.id] || (summary.byRival[rival.id] = { facilities: 0, operating: 0, workers: 0, production: {} });
      for (const facility of facilities) {
        summary.facilities++; ownerSummary.facilities++;
        const level = Number.isInteger(facility.level) ? clamp(facility.level, 1, 3) : 1;
        const capacity = JOBS_PER_LEVEL[facility.type] * level;
        const assigned = Math.min(capacity, workforce); workforce -= assigned;
        const active = facility.operational === false ? 0 : rival.stability >= 25 && foodSecure ? assigned : 0;
        const ledger = facility.ledger || (facility.ledger = createFacilityLedger());
        const lastInputs = emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS), lastOutputs = emptyFacilityAmounts(FACILITY_LEDGER_OUTPUT_KEYS);
        let status = "inactive", reason = "The settlement has no available local workforce.", staffing = capacity > 0 ? active / capacity : 0;
        if (facility.operational === false) { status = "paused"; reason = "Rival administration paused this facility."; }
        else if (assigned === 0) { status = "idle"; reason = "No local workers are available for this facility."; }
        else if (active === 0) { status = "inactive"; reason = foodSecure ? "Local stability is too low for normal shifts." : "Food insecurity has reduced local attendance."; }
        else {
          const definition = BUILDINGS[facility.type], desired = {};
          for (const [resource, rate] of Object.entries(definition.production)) {
            if (SHIPPING_RESOURCES.includes(resource)) desired[resource] = Math.floor(rate * level * factorFor(facility.type, rival.technologies) * staffing);
          }
          const requiredInputs = Object.fromEntries(Object.entries(definition.inputs || {}).map(([resource, rate]) => [resource, Math.ceil(rate * level * staffing)]));
          const missing = Object.entries(requiredInputs).filter(([resource, amount]) => (inventory[resource] || 0) < amount);
          const storageBlocked = Object.entries(desired).some(([resource, amount]) => amount > STOCKPILE_LIMIT - (inventory[resource] || 0));
          if (missing.length) { status = "shortage"; reason = "Local stockpile needs " + missing.map(([resource, amount]) => (amount - (inventory[resource] || 0)) + " " + resource).join(", ") + "."; }
          else if (storageBlocked) { status = "storage-full"; reason = "Local stockpile cannot accept the full production cycle."; }
          else {
            for (const [resource, amount] of Object.entries(requiredInputs)) { inventory[resource] = Math.max(0, (inventory[resource] || 0) - amount); lastInputs[resource] = amount; }
            for (const [resource, amount] of Object.entries(desired)) {
              inventory[resource] = Math.min(STOCKPILE_LIMIT, (inventory[resource] || 0) + amount);
              lastOutputs[resource] = amount; summary.production[resource] = (summary.production[resource] || 0) + amount;
              ownerSummary.production[resource] = (ownerSummary.production[resource] || 0) + amount;
            }
            status = "operating"; reason = active + "/" + capacity + " local workers active; output stored on " + territory.name + ".";
            summary.operating++; ownerSummary.operating++;
          }
        }
        summary.workers += active; ownerSummary.workers += active;
        ledger.lastTurn = state.turn; ledger.status = status; ledger.reason = reason.slice(0, 160);
        ledger.assignedWorkers = assigned; ledger.activeWorkers = active; ledger.staffingPercent = Math.round(staffing * 100);
        ledger.lastInputs = lastInputs; ledger.lastOutputs = lastOutputs;
        for (const key of FACILITY_LEDGER_INPUT_KEYS) ledger.totalInputs[key] = safeInt((ledger.totalInputs[key] || 0) + lastInputs[key]);
        for (const key of FACILITY_LEDGER_OUTPUT_KEYS) ledger.totalOutputs[key] = safeInt((ledger.totalOutputs[key] || 0) + lastOutputs[key]);
        facility.ledger = ledger;
        if (status === "shortage" || status === "storage-full") summary.shortages++;
      }
    }
    return summary;
  }
  function rivalFacilityTypeFor(state, rival, territory) {
    const stock = territory.stockpile || createStockpile();
    const facilities = (state.world?.rivalFacilities || []).filter(item => item.ownerId === rival.id && item.territoryId === territory.id);
    const count = type => facilities.filter(item => item.type === type).length;
    if (rival.resources.food < Math.ceil(rival.population / 12) + 18 && count("farm") < 2) return "farm";
    if (rival.economicPriority === "agriculture") return count("farm") < 3 ? "farm" : "market";
    if (rival.economicPriority === "commerce") return count("market") < 3 ? "market" : "farm";
    if (rival.economicPriority === "research") return count("academy") < 2 ? "academy" : "farm";
    if (rival.economicPriority === "extraction") return (stock.ore || 0) < 24 && count("mine") < 2 ? "mine" : "workshop";
    if (rival.economicPriority === "industry") {
      if ((stock.materials || 0) < 18 && count("workshop") < 2) return "workshop";
      if ((stock.ore || 0) < 14 && count("mine") < 2) return "mine";
      if ((stock.power || 0) < 10 && count("power") < 2) return "power";
      return count("factory") < 2 ? "factory" : "market";
    }
    if (rival.economicPriority === "defense") return count("power") < 2 ? "power" : "workshop";
    return "market";
  }
  function createRivalFacility(state, rival, territory, type) {
    if (!RIVAL_FACILITY_TYPES.includes(type)) throw new Error("Rival facility type is invalid.");
    const existing = [...(state.world?.rivalFacilities || []), ...(state.world?.placedBuildings || [])].filter(item => item.territoryId === territory.id);
    const obstacles = [...existing, ...(state.world?.resourceNodes || []).filter(item => item.territoryId === territory.id)];
    const point = rivalFacilityPosition(territory, existing.length, obstacles, state.seed);
    if (!validRemoteCitizenPoint(point, territory) || obstacles.some(item => Math.hypot(point.x - item.x, point.z - item.z) < 1.45)) return null;
    const facility = { id: "rival-facility-" + rival.id + "-" + territory.id + "-" + state.turn + "-" + (state.world.rivalFacilities.length + 1),
      ownerId: rival.id, territoryId: territory.id, type, x: point.x, z: point.z, level: 1, operational: true,
      priority: type === "farm" && rival.resources.food < 60 ? 2 : 1, ledger: createFacilityLedger() };
    state.world.rivalFacilities.push(facility);
    return facility;
  }
  function developRivalFacilityInfrastructure(state, rival, owned, summary) {
    const facilities = state.world.rivalFacilities || (state.world.rivalFacilities = []);
    if (state.turn % 6 === 0) {
      const upgrade = facilities.filter(item => item.ownerId === rival.id && owned.some(territory => territory.id === item.territoryId) && item.level < 3 && item.ledger?.status === "operating")
        .sort((a, b) => (b.ledger.activeWorkers || 0) - (a.ledger.activeWorkers || 0) || a.level - b.level || a.id.localeCompare(b.id))[0];
      if (upgrade) {
        const cost = { materials: Math.ceil(BUILDINGS[upgrade.type].cost.materials * .55 * upgrade.level), credits: Math.ceil(BUILDINGS[upgrade.type].cost.credits * .55 * upgrade.level) };
        if (rival.resources.materials >= cost.materials && rival.resources.credits >= cost.credits) {
          rival.resources.materials -= cost.materials; rival.resources.credits -= cost.credits; upgrade.level++;
          upgrade.ledger.status = "idle"; upgrade.ledger.reason = "Upgraded to level " + upgrade.level + "; awaiting the next production cycle.";
          upgrade.ledger.lastTurn = state.turn; upgrade.ledger.assignedWorkers = 0; upgrade.ledger.activeWorkers = 0; upgrade.ledger.staffingPercent = 0;
          upgrade.ledger.lastInputs = emptyFacilityAmounts(FACILITY_LEDGER_INPUT_KEYS); upgrade.ledger.lastOutputs = emptyFacilityAmounts(FACILITY_LEDGER_OUTPUT_KEYS);
          summary.facilitiesUpgraded++; rival.activity = "Upgraded a " + BUILDINGS[upgrade.type].name.toLowerCase() + " to level " + upgrade.level;
          rememberRival(rival, state.turn, "facility-upgrade", rival.activity);
          addEvent(state, rival.name + " upgraded a local " + BUILDINGS[upgrade.type].name.toLowerCase() + " to level " + upgrade.level + ".", "economy");
          return;
        }
      }
    }
    if (state.turn % 3 !== 0 || rival.stability < 35 || rival.resources.food < 25) return;
    const rivalFacilities = facilities.filter(item => item.ownerId === rival.id);
    const limit = Math.min(10, owned.length * 4);
    if (rivalFacilities.length >= limit) return;
    const territory = owned.filter(item => rivalFacilities.filter(facility => facility.territoryId === item.id).length < 4)
      .sort((a, b) => rivalFacilities.filter(f => f.territoryId === a.id).length - rivalFacilities.filter(f => f.territoryId === b.id).length || b.development - a.development || a.id.localeCompare(b.id))[0];
    if (!territory) return;
    const type = rivalFacilityTypeFor(state, rival, territory), cost = BUILDINGS[type].cost;
    if (rival.resources.materials < cost.materials || rival.resources.credits < cost.credits) return;
    const facility = createRivalFacility(state, rival, territory, type);
    if (!facility) return;
    rival.resources.materials -= cost.materials; rival.resources.credits -= cost.credits;
    summary.facilitiesBuilt++; rival.activity = "Built a " + BUILDINGS[type].name.toLowerCase() + " in " + territory.name;
    rememberRival(rival, state.turn, "facility-construction", rival.activity);
    addEvent(state, rival.name + " constructed a local " + BUILDINGS[type].name.toLowerCase() + " on " + territory.name + ".", "economy");
  }
  function developRivalTerritories(state) {
    const routes = state.world.shippingRoutes || (state.world.shippingRoutes = []);
    const summary = { harborsBuilt: 0, extractionSitesOpened: 0, routesOpened: 0, settlementsExpanded: 0, facilitiesBuilt: 0, facilitiesUpgraded: 0 };
    for (const rival of Object.values(state.rivals || {})) {
      const owned = (state.world.territories || []).filter(territory => territory.owner === rival.id);
      if (!owned.length) continue;
      const unservedPort = owned.find(territory => territory.harborLevel < 1);
      if (unservedPort && rival.resources.materials >= 40 && rival.resources.credits >= 65) {
        rival.resources.materials -= 40;
        rival.resources.credits -= 65;
        unservedPort.harborLevel = 1;
        summary.harborsBuilt++;
        rememberRival(rival, state.turn, "harbor-construction", rival.activity);
        addEvent(state, rival.name + " established a harbor on " + unservedPort.name + ".", "economy");
      }
      const activeSites = (state.world.resourceNodes || []).filter(node =>
        node.operational && !node.depleted && owned.some(territory => territory.id === node.territoryId)
      ).length;
      const siteLimit = Math.min(owned.length, 2);
      if (activeSites < siteLimit && rival.resources.materials >= 35 && rival.resources.credits >= 55) {
        const candidate = (state.world.resourceNodes || [])
          .filter(node => !node.operational && !node.depleted && node.quantity > 0 &&
            owned.some(territory => territory.id === node.territoryId && territory.harborLevel > 0))
          .sort((a, b) => b.quantity - a.quantity || a.id.localeCompare(b.id))[0];
        if (candidate) {
          rival.resources.materials -= 35;
          rival.resources.credits -= 55;
          candidate.operational = true;
          candidate.operatedSinceTurn = state.turn;
          summary.extractionSitesOpened++;
          rememberRival(rival, state.turn, "resource-extraction", rival.activity);
          addEvent(state, rival.name + " opened a " + candidate.resource.toLowerCase() + " extraction site.", "economy");
        }
      }
      if (state.turn % 4 === 0 && rival.stability >= 40 && rival.resources.food >= 25 &&
          rival.resources.materials >= 45 && rival.resources.credits >= 70) {
        const settlement = owned.filter(territory => territory.id !== "home" && territory.development < 100 &&
          (state.world.rivalFacilities || []).some(facility => facility.ownerId === rival.id && facility.territoryId === territory.id && (facility.ledger?.activeWorkers || 0) > 0) &&
          ((territory.stockpile?.food || 0) + rival.resources.food >= 25))
          .sort((a, b) => a.development - b.development || b.population - a.population || a.id.localeCompare(b.id))[0];
        if (settlement) {
          rival.resources.materials -= 45;
          rival.resources.credits -= 70;
          settlement.development = Math.min(100, settlement.development + 6);
          const profile = settlementProfile(settlement, state.rivals);
          summary.settlementsExpanded++;
          rival.activity = "Developed " + settlement.name + " into a " + profile.tier.toLowerCase() + " settlement";
          rememberRival(rival, state.turn, "settlement-development", rival.activity);
          addEvent(state, rival.name + " expanded its " + (profile.capital ? "capital" : "settlement") +
            " on " + settlement.name + " to a " + profile.tier.toLowerCase() + ".", "economy");
        }
      }
      developRivalFacilityInfrastructure(state, rival, owned, summary);
      const ports = owned.filter(territory => territory.harborLevel > 0);
      const rivalRoutes = routes.filter(route => (route.ownerId || "player") === rival.id);
      if (ports.length < 2 || rivalRoutes.length >= 3 || routes.length >= 50 ||
          rival.resources.materials < 20 || rival.resources.credits < 35) continue;
      const sourceNodes = (state.world.resourceNodes || [])
        .filter(node => node.operational && !node.depleted && node.quantity > 0 &&
          ports.some(territory => territory.id === node.territoryId))
        .sort((a, b) => {
          const aTerritory = ports.find(item => item.id === a.territoryId);
          const bTerritory = ports.find(item => item.id === b.territoryId);
          const aStock = aTerritory?.stockpile?.[Object.keys(RESOURCE_SITE_OUTPUT[a.resource] || {})[0]] || 0;
          const bStock = bTerritory?.stockpile?.[Object.keys(RESOURCE_SITE_OUTPUT[b.resource] || {})[0]] || 0;
          return bStock - aStock || b.quantity - a.quantity || a.id.localeCompare(b.id);
        });
      let opened = false;
      for (const node of sourceNodes) {
        const source = ports.find(territory => territory.id === node.territoryId);
        const resource = Object.keys(RESOURCE_SITE_OUTPUT[node.resource] || {})[0];
        if (!source || !SHIPPING_RESOURCES.includes(resource)) continue;
        const destinations = ports.filter(territory => territory.id !== source.id)
          .sort((a, b) => Math.hypot(a.x - source.x, a.z - source.z) - Math.hypot(b.x - source.x, b.z - source.z) || a.id.localeCompare(b.id));
        for (const destination of destinations) {
          if (routes.some(route => (route.ownerId || "player") === rival.id &&
              route.sourceId === source.id && route.destinationId === destination.id && route.resource === resource)) continue;
          const distance = Math.hypot(destination.x - source.x, destination.z - source.z);
          const travelTurns = clamp(Math.ceil(distance / 18) - (rival.technologies.includes("logistics") ? 1 : 0), 1, 5);
          rival.resources.materials -= 20;
          rival.resources.credits -= 35;
          const route = {
            id: "rival-" + rival.id + "-" + state.turn + "-" + (routes.length + 1),
            ownerId: rival.id, sourceId: source.id, destinationId: destination.id, resource,
            capacity: shippingRouteCapacity(source, destination), travelTurns,
            status: "active", inTransit: null, createdTurn: state.turn,
            loadedTotal: 0, deliveredTotal: 0, lastLoadedTurn: null, lastDeliveredTurn: null
          };
          routes.push(route);
          summary.routesOpened++;
          rememberRival(rival, state.turn, "maritime-trade", rival.activity);
          addEvent(state, rival.name + " opened a " + resource + " shipping lane between its islands.", "economy");
          opened = true;
          break;
        }
        if (opened) break;
      }
      if (!opened) {
        const stockSources = ports.flatMap(source => SHIPPING_RESOURCES.map(resource => ({ source, resource, stock: source.stockpile?.[resource] || 0 })))
          .filter(item => item.stock >= 20).sort((a, b) => b.stock - a.stock || a.source.id.localeCompare(b.source.id) || a.resource.localeCompare(b.resource));
        for (const candidate of stockSources) {
          const destinations = ports.filter(item => item.id !== candidate.source.id)
            .sort((a, b) => Math.hypot(a.x - candidate.source.x, a.z - candidate.source.z) - Math.hypot(b.x - candidate.source.x, b.z - candidate.source.z) || a.id.localeCompare(b.id));
          for (const destination of destinations) {
            if (routes.some(route => (route.ownerId || "player") === rival.id && route.sourceId === candidate.source.id && route.destinationId === destination.id && route.resource === candidate.resource)) continue;
            if (rival.resources.materials < 20 || rival.resources.credits < 35) break;
            const distance = Math.hypot(destination.x - candidate.source.x, destination.z - candidate.source.z);
            const travelTurns = clamp(Math.ceil(distance / 18) - (rival.technologies.includes("logistics") ? 1 : 0), 1, 5);
            rival.resources.materials -= 20; rival.resources.credits -= 35;
            routes.push({ id: "rival-" + rival.id + "-" + state.turn + "-" + (routes.length + 1), ownerId: rival.id,
              sourceId: candidate.source.id, destinationId: destination.id, resource: candidate.resource,
              capacity: shippingRouteCapacity(candidate.source, destination), travelTurns, status: "active", inTransit: null,
              createdTurn: state.turn, loadedTotal: 0, deliveredTotal: 0, lastLoadedTurn: null, lastDeliveredTurn: null });
            summary.routesOpened++; rememberRival(rival, state.turn, "facility-shipping", "Opened a " + candidate.resource + " route from local facility stock.");
            addEvent(state, rival.name + " opened a " + candidate.resource + " cargo route from " + candidate.source.name + " to " + destination.name + ".", "economy");
            opened = true; break;
          }
          if (opened) break;
        }
      }
    }
    return summary;
  }
  function territoryClaimCost(state) {
    return {
      materials: Math.max(35, 60 - (state.technologies.includes("logistics") ? 10 : 0)),
      credits: Math.max(60, 100 - (state.technologies.includes("commerce") ? 15 : 0)),
      influence: 12
    };
  }
  function claimTerritory(state, territoryId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const territory = (state.world?.territories || []).find(item => item.id === territoryId);
    if (!territory || territory.id === "home") throw new Error("Territory not found.");
    if (territory.owner !== "unclaimed") throw new Error("This island is already controlled by another nation.");
    const cost = territoryClaimCost(state);
    if (state.resources.materials < cost.materials || state.resources.credits < cost.credits || state.resources.influence < cost.influence) {
      throw new Error("Claiming this island requires " + cost.materials + " materials, " + cost.credits + " credits and " + cost.influence + " influence.");
    }
    state.resources.materials -= cost.materials;
    state.resources.credits -= cost.credits;
    state.resources.influence -= cost.influence;
    territory.owner = "player";
    syncNationalPopulation(state);
    territory.claimedTurn = state.turn;
    territory.development = Math.min(100, territory.development + 5);
    addEvent(state, "Your nation claimed " + territory.name + ". It now adds 3 credits and 1 influence each turn.", "milestone");
    return territory;
  }
  function territoryEffects(state) {
    const controlled = (state.world?.territories || []).filter(territory => territory.id !== "home" && territory.owner === "player").length;
    return { controlled, credits: controlled * 3, influence: controlled };
  }
  function expandRivals(state) {
    const territories = state.world?.territories || [];
    const unclaimed = territories.filter(territory => territory.owner === "unclaimed");
    if (!unclaimed.length) return null;
    const expansionists = Object.values(state.rivals || {}).filter(rival =>
      rival.traits.includes("expansionist") || rival.economicPriority === "extraction" || rival.militaryPriority === "expansion"
    ).sort((a, b) => {
      const score = rival => (rival.traits.includes("expansionist") ? 3 : 0) + (rival.economicPriority === "extraction" ? 2 : 0) + (rival.militaryPriority === "expansion" ? 1 : 0);
      return score(b) - score(a) || a.id.localeCompare(b.id);
    });
    for (const rival of expansionists) {
      const allied = state.diplomacy.treaties.some(treaty => treaty.rivalId === rival.id && treaty.kind === "alliance" && treaty.status === "active");
      if (allied || rival.relation >= 65 || rival.resources.materials < 35 || rival.resources.credits < 55 || rival.resources.influence < 5) continue;
      const owned = territories.filter(territory => territory.owner === rival.id);
      const target = unclaimed.slice().sort((a, b) => {
        const distance = territory => owned.length ? Math.min(...owned.map(item => Math.hypot(item.x - territory.x, item.z - territory.z))) : 0;
        return distance(a) - distance(b) || a.id.localeCompare(b.id);
      })[0];
      if (!target) continue;
      rival.resources.materials -= 35;
      rival.resources.credits -= 55;
      rival.resources.influence -= 5;
      target.owner = rival.id;
      target.claimedTurn = state.turn;
      target.development = Math.min(100, target.development + 3);
      rival.activity = "Expanded into " + target.name;
      rival.stance = "Expanding frontier";
      rememberRival(rival, state.turn, "territorial-expansion", "Claimed " + target.name);
      addEvent(state, rival.name + " expanded into " + target.name + ".", "diplomacy");
      return target;
    }
    return null;
  }
  function developResourceSite(state, nodeId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const node = state.world && Array.isArray(state.world.resourceNodes) ? state.world.resourceNodes.find(item => item.id === nodeId) : null;
    if (!node || !Object.hasOwn(RESOURCE_SITE_OUTPUT, node.resource)) throw new Error("Resource deposit not found.");
    const territory = (state.world.territories || []).find(item => item.id === (node.territoryId || "home"));
    if (!territory || territory.owner !== "player") throw new Error("You must control this island before establishing an extraction site.");
    if (node.operational) throw new Error("This resource deposit is already operational.");
    if (Number.isInteger(node.operatedSinceTurn)) throw new Error("This extraction site is paused; resume it instead of paying to establish it again.");
    if (node.depleted || node.quantity <= 0) throw new Error("This resource deposit is depleted.");
    if (state.resources.materials < RESOURCE_SITE_COST.materials || state.resources.credits < RESOURCE_SITE_COST.credits) throw new Error("Establishing an extraction site requires 35 materials and 55 credits.");
    state.resources.materials -= RESOURCE_SITE_COST.materials;
    state.resources.credits -= RESOURCE_SITE_COST.credits;
    node.operational = true;
    node.operatedSinceTurn = state.turn;
    addEvent(state, "Established a " + node.resource.toLowerCase() + " extraction site on the island.", "economy");
    return node;
  }
  function setResourceSiteOperational(state, nodeId, operational) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (typeof operational !== "boolean") throw new Error("Extraction state must be active or paused.");
    const node = state.world && Array.isArray(state.world.resourceNodes)
      ? state.world.resourceNodes.find(item => item.id === nodeId) : null;
    if (!node || !Object.hasOwn(RESOURCE_SITE_OUTPUT, node.resource)) throw new Error("Resource deposit not found.");
    const territory = (state.world.territories || []).find(item => item.id === (node.territoryId || "home"));
    if (!territory || territory.owner !== "player") throw new Error("You must control this island before managing its extraction site.");
    if (node.depleted || node.quantity <= 0) throw new Error("This resource deposit is depleted.");
    if (!Number.isInteger(node.operatedSinceTurn)) throw new Error("Establish the extraction site before changing its operating state.");
    if (node.operational === operational) throw new Error(operational ? "This extraction site is already active." : "This extraction site is already paused.");
    node.operational = operational;
    addEvent(state, node.resource + " extraction on " + territory.name + (operational ? " resumed." : " paused."), "economy");
    return node;
  }
  function economicSnapshot(state) {
    const population = nationalPopulationFor(state);
    const homeTerritory = state.world?.territories?.find(territory => territory.id === "home");
    const homePopulation = homeTerritory?.population ?? population;
    const districts = districtEffects(state);
    const military = militaryEffects(state);
    const employment = employmentSnapshot(state);
    const civilianHomePopulation = Math.max(0, homePopulation - (homeTerritory?.garrison || 0) * GARRISON_MANPOWER_PER_UNIT);
    const homeJobs = workforceFor(state.buildings);
    const jobs = homeJobs + districts.workforce + military.manpower;
    const employed = Math.min(homeJobs, civilianHomePopulation) + districts.employed + military.manpower;
    const staffing = homeJobs > 0 ? Math.min(1, civilianHomePopulation / homeJobs) : 1;
    const creator = creatorEffects(state);
    const unplaced = unplacedBuildingLevels(state);
    const base = productionFor(unplaced, state.technologies);
    const renewablePower = worldEventActiveThisTurn(state, "energy_crisis") ? 0 : RENEWABLE_POWER_OUTPUT.wind + RENEWABLE_POWER_OUTPUT.solar;
    const industry = industrialOutput({ ...state.resources,
      materials: clamp(state.resources.materials + Math.floor(base.materials * staffing), 0, RESOURCE_LIMIT),
      ore: clamp(state.resources.ore + Math.floor(base.ore * staffing), 0, RESOURCE_LIMIT),
      power: clamp(state.resources.power + Math.floor(base.power * staffing) + renewablePower, 0, RESOURCE_LIMIT)
    }, unplaced, state.technologies, civilianHomePopulation, homeJobs);
    industry.production.power += renewablePower;
    const siteOutput = resourceSiteEffects(state);
    for (const [resource, amount] of Object.entries(siteOutput)) industry.production[resource] += amount;
    const homeInventory = { ...state.resources };
    for (const resource of RESOURCE_KEYS) homeInventory[resource] = clamp((homeInventory[resource] || 0) + (industry.production[resource] || 0), 0, RESOURCE_LIMIT);
    for (const [resource, amount] of Object.entries(industry.inputs)) homeInventory[resource] = Math.max(0, (homeInventory[resource] || 0) - amount);
    const facilityPlan = facilityProductionPlan(state, homeInventory, false, employment);
    for (const [resource, amount] of Object.entries(facilityPlan.production)) industry.production[resource] += amount;
    for (const [resource, amount] of Object.entries(facilityPlan.inputs)) industry.inputs[resource] += amount;
    for (const [resource, amount] of Object.entries(creator.production)) industry.production[resource] += amount;
    for (const [resource, amount] of Object.entries(districts.production)) industry.production[resource] += amount;
    const roads = roadEffects(state);
    industry.production.logistics += roads.logistics;
    for (const [resource, amount] of Object.entries(roads.production)) industry.production[resource] += amount;
    const shipping = shippingEffects(state);
    industry.production.logistics += shipping.activeRoutes;
    const territories = territoryEffects(state);
    industry.production.credits += territories.credits;
    return { population, production: industry.production, territoryInfluence: territories.influence, shipping, military, employment,
      facilities: facilityPlan.facilities, regionalProduction: facilityPlan.regional,
      consumption: { food: Math.ceil(population / (12 + Math.min(8, industry.production.logistics))), ...industry.inputs },
      workforce: jobs, employed, requiredJobs: Math.ceil(population / 10), activeFactories: industry.activeFactories };
  }
  function build(state, id) {
    const definition = BUILDINGS[id];
    if (!definition) throw new Error("Unknown building.");
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (id === "transport" && state.buildings.transport >= 8) throw new Error("Transport hub limit reached.");
    if ((state.buildings[id] || 0) >= 10_000) throw new Error("Building level limit reached.");
    for (const [key, cost] of Object.entries(definition.cost)) if (state.resources[key] < cost) throw new Error("Not enough " + key + ".");
    for (const [key, cost] of Object.entries(definition.cost)) state.resources[key] -= cost;
    state.buildings[id] = (state.buildings[id] || 0) + 1;
    if (id === "factory" && !state.achievements.includes("industrialist")) state.achievements.push("industrialist");
    for (const rival of Object.values(state.rivals)) rememberRival(rival, state.turn, "player-investment", "The player expanded " + definition.name.toLowerCase());
    addEvent(state, definition.name + " upgraded to level " + state.buildings[id] + ".", "player");
    updateObjectives(state);
    return state;
  }
  function trade(state, resource, amount) {
    if (!MARKET_RESOURCES.includes(resource) || !Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 1000) throw new Error("Trade order is invalid.");
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const price = state.market.prices[resource];
    if (amount > 0) {
      const cost = Math.ceil(amount * price);
      if (state.resources.credits < cost) throw new Error("Not enough credits.");
      if (state.market.stock[resource] < amount) throw new Error("The world market does not have enough stock.");
      if (state.resources[resource] + amount > RESOURCE_LIMIT) throw new Error(resource + " storage limit reached.");
      state.resources.credits -= cost;
      state.resources[resource] += amount;
      state.market.stock[resource] -= amount;
    } else {
      const quantity = -amount;
      if (state.resources[resource] < quantity) throw new Error("Not enough " + resource + ".");
      if (state.market.stock[resource] + quantity > RESOURCE_LIMIT) throw new Error("World market storage limit reached.");
      state.resources[resource] -= quantity;
      state.resources.credits = Math.min(RESOURCE_LIMIT, state.resources.credits + Math.floor(quantity * price));
      state.market.stock[resource] = Math.min(RESOURCE_LIMIT, state.market.stock[resource] + quantity);
    }
    campaignProgress(state, "tradeVolume", Math.abs(amount));
    addEvent(state, (amount > 0 ? "Bought " : "Sold ") + Math.abs(amount) + " " + resource + " at " + price + " credits each.", "trade");
    for (const rival of Object.values(state.rivals)) rememberRival(rival, state.turn, "player-trade", "The player " + (amount > 0 ? "imported " : "exported ") + Math.abs(amount) + " " + resource);
    updateObjectives(state);
    return state;
  }
  function research(state, id) {
    const technology = TECHNOLOGIES[id];
    if (!technology) throw new Error("Unknown technology.");
    if (state.technologies.includes(id)) throw new Error("Technology already researched.");
    const missing = (technology.requires || []).filter(required => !state.technologies.includes(required));
    if (missing.length) throw new Error("Research prerequisite missing: " + missing.map(required => TECHNOLOGIES[required].name).join(", ") + ".");
    if (state.resources.science < technology.cost) throw new Error("Not enough science.");
    state.resources.science -= technology.cost;
    state.technologies.push(id);
    if (id === "logistics") {
      for (const route of state.world.shippingRoutes || []) {
        route.travelTurns = Math.max(1, route.travelTurns - 1);
        if (route.inTransit) route.inTransit.remainingTurns = Math.max(1, route.inTransit.remainingTurns - 1);
      }
    }
    if (id === "governance") state.nation.stability = Math.min(100, state.nation.stability + 10);
    addEvent(state, "Researched " + technology.name + ".", "research");
    for (const rival of Object.values(state.rivals)) rememberRival(rival, state.turn, "player-research", "The player researched " + technology.name);
    updateObjectives(state);
    return state;
  }
  function sendGift(state, rivalId, credits = 20) {
    const rival = state.rivals[rivalId];
    if (!rival) throw new Error("Unknown nation.");
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (!Number.isInteger(credits) || credits < 10 || credits > 500 || state.resources.credits < credits) throw new Error("Gift amount is invalid or unaffordable.");
    state.resources.credits -= credits;
    const relationGain = Math.max(2, Math.floor(credits / 5));
    rival.relation = clamp(rival.relation + relationGain, -100, 100);
    state.resources.influence = Math.min(RESOURCE_LIMIT, state.resources.influence + Math.floor(credits / 10));
    addEvent(state, "Sent " + credits + " credits in aid to " + rival.name + ".", "diplomacy");
    rememberRival(rival, state.turn, "player-aid", "The player sent " + credits + " credits in aid", relationGain);
    updateObjectives(state);
    return state;
  }
  function offerTreaty(state, rivalId, kind) {
    const rival = state.rivals[rivalId];
    if (!rival || !["trade", "research", "alliance", "non-aggression"].includes(kind)) throw new Error("Treaty offer is invalid.");
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (rival.relation < (kind === "alliance" ? 50 : 20)) throw new Error(rival.name + " does not trust your nation enough.");
    const id = rivalId + ":" + kind;
    if (state.diplomacy.treaties.some(t => t.id === id && t.status === "active")) throw new Error("This agreement is already active.");
    state.diplomacy.treaties.push({ id, rivalId, kind, status: "active", startedTurn: state.turn, duration: kind === "alliance" ? 12 : 5 });
    rival.treaties.push(kind);
    campaignProgress(state, "agreementsSigned");
    addEvent(state, rival.name + " signed a " + kind + " agreement.", "diplomacy");
    rememberRival(rival, state.turn, "agreement", "Signed a " + kind + " agreement with the player");
    updateObjectives(state);
    return state;
  }
  function declareConflict(state, rivalId, targetTerritoryId = null) {
    const rival = state.rivals[rivalId];
    if (!rival) throw new Error("Unknown nation.");
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (targetTerritoryId !== null) {
      const target = (state.world?.territories || []).find(territory => territory.id === targetTerritoryId);
      if (!target || target.owner !== rivalId) throw new Error("Choose a territory currently controlled by " + rival.name + ".");
    }
    if (rival.relation > -20) throw new Error("Relations must fall to -20 before conflict can be declared.");
    if (state.diplomacy.treaties.some(t => t.rivalId === rivalId && t.kind === "alliance" && t.status === "active")) throw new Error("An active alliance prevents conflict.");
    if (state.diplomacy.treaties.some(t => t.rivalId === rivalId && t.kind === "non-aggression" && t.status === "active")) throw new Error("An active non-aggression pact prevents conflict.");
    if (state.diplomacy.conflicts.some(c => c.rivalId === rivalId && c.status === "active")) throw new Error("Conflict is already active.");
    if (state.resources.credits < 25 || state.resources.power < 10) throw new Error("Conflict requires 25 credits and 10 power.");
    state.resources.credits -= 25;
    rival.relation = -100;
    for (const treaty of state.diplomacy.treaties) {
      if (treaty.rivalId === rivalId && treaty.status === "active") treaty.status = "expired";
    }
    addEvent(state, "Prior agreements with " + rival.name + " were voided by the conflict.", "diplomacy");
    const conflict = { rivalId, status: "active", startedTurn: state.turn, playerScore: 0, rivalScore: 0 };
    if (targetTerritoryId !== null) conflict.targetTerritoryId = targetTerritoryId;
    state.diplomacy.conflicts.push(conflict);
    addEvent(state, "Conflict declared with " + rival.name + ". Armies are mobilizing.", "conflict");
    rememberRival(rival, state.turn, "player-conflict", "The player declared conflict and voided prior agreements", -80);
    return state;
  }
  function makePeace(state, rivalId) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const conflict = state.diplomacy.conflicts.find(c => c.rivalId === rivalId && c.status === "active");
    if (!conflict) throw new Error("There is no active conflict with that nation.");
    if (state.resources.credits < 35) throw new Error("A peace delegation requires 35 credits.");
    state.resources.credits -= 35;
    conflict.status = "peace";
    conflict.endedTurn = state.turn;
    if (conflict.initiator === "rival" && conflict.targetTerritoryId) {
      const target = (state.world?.territories || []).find(territory => territory.id === conflict.targetTerritoryId);
      if (target && target.counterattackStatus === "active") {
        target.counterattackStatus = "withdrawn";
        target.counterattackForce = 0;
      }
    }
    state.rivals[rivalId].relation = Math.max(-25, state.rivals[rivalId].relation);
    addEvent(state, "A peace accord ended the conflict with " + state.rivals[rivalId].name + ".", "diplomacy");
    rememberRival(state.rivals[rivalId], state.turn, "peace", "The player negotiated an end to conflict");
    return state;
  }
  function registerCreation(state, creation) {
    if (!creation || typeof creation !== "object") throw new Error("Creation details are required.");
    const creator = String(creation.creator || "").trim().slice(0, 48);
    const title = String(creation.title || "").trim().slice(0, 64);
    const description = String(creation.description || "").trim().slice(0, 500);
    const category = String(creation.category || "Design").trim().slice(0, 32);
    if (!creator || !title) throw new Error("Creator and title are required.");
    if (!CREATOR_EFFECTS[category]) throw new Error("Choose a supported Creator Studio category.");
    if (state.creatorEconomy.publications.length >= MAX_CREATOR_PUBLICATIONS) throw new Error("Creator lifetime publication limit reached.");
    let id = "creation-" + state.turn + "-" + state.seed + "-" + state.creations.length, suffix = 0;
    while (state.creations.some(existing => existing.id === id)) id = "creation-" + state.turn + "-" + state.seed + "-" + state.creations.length + "-" + (++suffix);
    const item = { id, creator, creatorId: creatorIdFor(creator), title, description, category, createdTurn: state.turn, archived: false, commissioned: false, commissionedTurn: null };
    state.creations.unshift(item);
    state.creatorEconomy.publications.push({ id, creatorId: item.creatorId, creator, title, category, turn: state.turn });
    addEvent(state, "Creator entry registered: " + title + ".", "creator");
    return item;
  }
  function commissionCreation(state, id) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    const creation = state.creations.find(item => item.id === id);
    if (!creation) throw new Error("Creation entry not found.");
    if (creation.archived) throw new Error("Archived designs cannot be commissioned.");
    if (!CREATOR_EFFECTS[creation.category]) throw new Error("This creation category cannot be commissioned.");
    if (creation.commissioned) throw new Error("This creation is already commissioned.");
    if (state.creations.filter(item => item.commissioned).length >= MAX_COMMISSIONED_CREATIONS) throw new Error("Creator Studio supports three active commissions.");
    const firstCommission = !state.creatorEconomy.commissions.some(item => item.designId === id);
    if (firstCommission) {
      for (const [resource, cost] of Object.entries(CREATOR_COMMISSION_COST)) if (state.resources[resource] < cost) throw new Error("Not enough " + resource + " to commission this design.");
      for (const [resource, cost] of Object.entries(CREATOR_COMMISSION_COST)) state.resources[resource] -= cost;
      state.creatorEconomy.commissions.push({ designId: id, creatorId: creation.creatorId, turn: state.turn });
    }
    creation.commissioned = true;
    creation.commissionedTurn = state.turn;
    addEvent(state, (firstCommission ? "Commissioned" : "Reactivated") + " creator design: " + creation.title + " (" + CREATOR_EFFECTS[creation.category].label + ").", "creator");
    return creation;
  }
  function withdrawCreation(state, id) {
    const creation = state.creations.find(item => item.id === id);
    if (!creation) throw new Error("Creation entry not found.");
    if (!creation.commissioned) throw new Error("This creation is not commissioned.");
    creation.commissioned = false;
    creation.commissionedTurn = null;
    addEvent(state, "Withdrew creator design: " + creation.title + ". Its ongoing effect has ended.", "creator");
    return creation;
  }
  function creatorEffects(state) {
    const effects = { production: { materials: 0, science: 0, credits: 0 }, capacity: 0, stability: 0, influence: 0 };
    for (const creation of state.creations) {
      if (!creation.commissioned || creation.archived) continue;
      const effect = creatorEffectFor(creation.category, creatorProgress(state, creation.creatorId).level);
      for (const [resource, amount] of Object.entries(effect.production || {})) effects.production[resource] += amount;
      effects.capacity += effect.capacity || 0;
      effects.stability += effect.stability || 0;
      effects.influence += effect.influence || 0;
    }
    return effects;
  }
  function creatorEffectFor(category, level = 1) {
    const base = CREATOR_EFFECTS[category];
    if (!base) return null;
    const effect = copy(base), tier = Math.floor((clamp(Number.isFinite(level) ? Math.floor(level) : 1, 1, 20) - 1) / 5);
    if (effect.production) for (const resource of Object.keys(effect.production)) effect.production[resource] += tier;
    if (effect.capacity) effect.capacity += tier * 5;
    if (effect.stability) effect.stability += Math.floor((clamp(level, 1, 20) - 1) / 10);
    if (effect.influence) effect.influence += Math.floor((clamp(level, 1, 20) - 1) / 10);
    return effect;
  }
  function creatorProgress(state, creatorId) {
    const publications = state.creatorEconomy.publications.filter(item => item.creatorId === creatorId);
    const commissions = state.creatorEconomy.commissions.filter(item => item.creatorId === creatorId);
    const adoptions = state.creatorEconomy.adoptions.filter(item => item.creatorId === creatorId);
    const successfulUses = adoptions.filter(item => item.successfulUseTurn !== null).length;
    const experience = successfulUses * 10;
    return { creatorId, creator: publications[0]?.creator || "Unknown creator", published: publications.length, commissioned: commissions.length,
      activeUses: adoptions.filter(item => item.active).length, successfulUses, experience,
      reputation: Math.min(100, successfulUses * 5), level: Math.min(20, 1 + Math.floor(experience / 50)) };
  }
  function creatorProfiles(state) {
    return [...new Set(state.creatorEconomy.publications.map(item => item.creatorId))].map(id => creatorProgress(state, id));
  }
  function designDemandForNation(state, nation, category) {
    const player = nation === state.nation, resources = player ? state.resources : nation.resources, buildings = nation.buildings;
    const population = nation.population, stability = nation.stability, active = key => state.world.activeEvents.some(event => event.key === key && (event.status === "pending" || (event.status === "active" && (event.remainingTurns > 0 || event.lastAppliedTurn === state.turn))));
    const avgRelation = player ? Object.values(state.rivals).reduce((sum, rival) => sum + rival.relation, 0) / Math.max(1, Object.keys(state.rivals).length) : nation.relation;
    let score = 0, reason = "Current national conditions create little need for this design.";
    if (category === "City Design") {
      const cap = 250 + safeInt(buildings.housing, 0, 10_000) * 50 + (nation.technologies?.includes("medicine") ? 100 : 0);
      score = clamp(Math.floor((population / cap - 0.7) * 300), 0, 100);
      reason = score ? "Population is approaching available city capacity." : "Population can still grow within existing city capacity.";
    } else if (category === "Building") {
      score = clamp(100 - resources.materials * 2, 0, 100);
      const foodNeed = Math.ceil(population / 12), foodLow = resources.food < foodNeed * 3;
      if (foodLow || active("food_shortage")) { score = clamp(score + 35, 0, 100); reason = "Food pressure makes farm construction a priority; construction materials support that expansion."; }
      else if (active("infrastructure_opportunity")) { score = clamp(score + 25, 0, 100); reason = "A regional infrastructure opportunity increases demand for construction inputs."; }
      else if (buildings.factory > 0 && resources.materials < 70) reason = "Factories compete for scarce materials with construction projects.";
      else reason = score ? "Low material reserves constrain new infrastructure." : "Construction reserves are currently healthy.";
    } else if (category === "Technology") {
      const science = resources.science, researchTrait = nation.traits?.includes("research");
      score = clamp(90 - science * 2 + (researchTrait ? 10 : 0), 0, 100);
      reason = researchTrait ? "Research-focused nations need science to stay ahead in the technology race." : "Available science is below the cost of the next research breakthrough.";
    } else if (category === "Business") {
      const lastBalance = player ? state.economy.lastBalance : (resources.credits < 60 ? -1 : 0);
      score = clamp((180 - resources.credits) / 2 + (lastBalance < 0 ? 35 : 0) + (player && state.economy.phase === "recession" ? 25 : 0), 0, 100);
      reason = lastBalance < 0 || (player && state.economy.phase === "recession") ? "A weak treasury or recession raises demand for reliable income." : "Treasury reserves set the current demand for new businesses.";
    } else if (category === "Artwork") {
      score = clamp(100 - stability, 0, 100);
      if (active("political_instability") || active("natural_disaster")) score = clamp(score + 20, 0, 100);
      reason = stability < 70 ? "Low stability makes public confidence and civic cohesion valuable." : "National stability is high, so civic support is less urgent.";
    } else if (category === "World Lore") {
      score = clamp(60 - resources.influence * 3 + Math.max(0, 25 - avgRelation), 0, 100);
      reason = avgRelation < 15 ? "Weak diplomatic relationships increase the value of influence." : "Current influence and relations set diplomatic demand.";
    }
    return { score: Math.round(score), reason };
  }
  function creatorDemand(state) {
    return Object.keys(CREATOR_EFFECTS).map(category => {
      const nations = [{ id: "player", name: state.nation.name, nation: { ...state.nation, resources: state.resources, buildings: state.buildings, technologies: state.technologies, relation: 0 } }, ...Object.values(state.rivals).map(nation => ({ id: nation.id, name: nation.name, nation }))];
      const ranked = nations.map(item => ({ ...item, ...designDemandForNation(state, item.nation, category) })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
      const leader = ranked[0];
      return { category, score: leader.score, reason: leader.reason, nations: ranked.filter(item => item.score >= Math.max(35, leader.score - 15)).map(item => ({ id: item.id, name: item.name, score: item.score })) };
    });
  }
  function selectRivalDesign(state, rival) {
    let current = state.creatorEconomy.adoptions.find(item => item.rivalId === rival.id && item.active);
    if (current) {
      const design = state.creations.find(item => item.id === current.designId && !item.archived);
      const demand = design && designDemandForNation(state, rival, design.category);
      if (design && demand.score >= 30) return { adoption: current, design, demand };
      current.active = false;
    }
    const lastChoice = state.creatorEconomy.adoptions.filter(item => item.rivalId === rival.id).reduce((latest, item) => Math.max(latest, item.lastAdoptedTurn), 0);
    if (lastChoice && state.turn - lastChoice < 3) return null;
    const candidates = state.creations.filter(item => !item.archived).map(design => ({ design, demand: designDemandForNation(state, rival, design.category) }))
      .filter(item => item.demand.score >= 45)
      .sort((a, b) => b.demand.score - a.demand.score || a.design.id.localeCompare(b.design.id));
    const choice = candidates.find(item => {
      const existing = state.creatorEconomy.adoptions.find(adoption => adoption.designId === item.design.id && adoption.rivalId === rival.id);
      return !existing || !existing.active;
    });
    if (!choice) return null;
    let adoption = state.creatorEconomy.adoptions.find(item => item.designId === choice.design.id && item.rivalId === rival.id);
    if (!adoption) {
      adoption = { id: "creator-adoption-" + state.creatorEconomy.nextAdoptionId++, designId: choice.design.id, creatorId: choice.design.creatorId, rivalId: rival.id,
        firstAdoptedTurn: state.turn, lastAdoptedTurn: state.turn, active: true, lastUsedTurn: null, usageTurns: 0, successfulUseTurn: null,
        rewardClaimed: false, rewardDemand: 0, rewardCredits: 0 };
      state.creatorEconomy.adoptions.push(adoption);
    } else { adoption.lastAdoptedTurn = state.turn; adoption.active = true; }
    rival.activity = "Adopted " + choice.design.title + " for " + choice.demand.reason.toLowerCase();
    rival.stance = "Using creator design: " + choice.design.title;
    rememberRival(rival, state.turn, "design-adoption", rival.activity);
    addEvent(state, rival.name + " adopted " + choice.design.title + ".", "creator", { summary: choice.demand.reason, affectedNationIds: ["player", rival.id] });
    return { adoption, design: choice.design, demand: choice.demand };
  }
  function completeCreatorUse(state, adoption, demandScore) {
    adoption.lastUsedTurn = state.turn;
    adoption.usageTurns = Math.min(RESOURCE_LIMIT, adoption.usageTurns + 1);
    if (adoption.successfulUseTurn !== null) return 0;
    adoption.successfulUseTurn = state.turn;
    adoption.rewardClaimed = true;
    adoption.rewardDemand = clamp(Math.floor(demandScore), 0, 100);
    const reward = Math.min(5 + Math.floor(adoption.rewardDemand / 20), RESOURCE_LIMIT - state.resources.credits);
    adoption.rewardCredits = reward;
    state.resources.credits += reward;
    state.creatorEconomy.totalRoyalties += reward;
    state.creatorEconomy.lastTurnRoyalties += reward;
    addEvent(state, "Successful use of " + (state.creations.find(item => item.id === adoption.designId)?.title || "a creator design") + " earned " + reward + " credits.", "creator", { summary: "A rival used the design while category demand was " + adoption.rewardDemand + "/100.", affectedNationIds: ["player", adoption.rivalId] });
    return reward;
  }
  function deleteCreation(state, id) {
    const index = state.creations.findIndex(c => c.id === id);
    if (index < 0) throw new Error("Creation entry not found.");
    if (state.creations[index].commissioned) throw new Error("Withdraw an active commission before removing its design.");
    if (state.creatorEconomy.adoptions.some(adoption => adoption.designId === id && adoption.active)) throw new Error("A rival is actively using this design. Wait for that use to end before archiving it.");
    state.creations[index].archived = true;
  }
  function resolveObjectives(state) {
    if (state.status !== "playing") return;
    const campaign = CAMPAIGNS[state.campaign.id];
    if (!campaign) return;
    for (const objective of campaign.objectives) {
      if (state.campaign.completedObjectives.includes(objective.id)) continue;
      let complete = false;
      if (objective.resource) complete = state.resources[objective.resource] >= objective.target;
      if (objective.buildings) complete = Object.values(state.buildings).reduce((a, b) => a + b, 0) - state.campaign.buildingStart >= objective.target;
      if (objective.building) complete = state.buildings[objective.building] >= objective.target;
      if (objective.relations) complete = Object.values(state.rivals).some(r => r.relation >= objective.target);
      if (objective.technologies) complete = state.technologies.length >= objective.target;
      if (objective.turn) complete = state.turn >= objective.turn;
      if (objective.stability) complete = state.nation.stability >= objective.stability;
      if (objective.population) complete = state.nation.population >= objective.population;
      if (objective.treaty) complete = state.diplomacy.treaties.some(t => t.kind === objective.treaty && t.status === "active");
      if (objective.progress) complete = state.campaign.progress[objective.progress] >= objective.target;
      if (complete) {
        state.campaign.completedObjectives.push(objective.id);
        addEvent(state, "Campaign objective completed: " + objective.text + ".", "milestone", { summary: "This objective advanced your " + campaign.phases[objective.phase] + " campaign phase.", affectedNationIds: ["player"] });
      }
    }
    const previousPhase = state.campaign.phaseIndex;
    while (state.campaign.phaseIndex < campaign.phases.length && campaign.objectives.filter(o => o.phase === state.campaign.phaseIndex).every(o => state.campaign.completedObjectives.includes(o.id))) state.campaign.phaseIndex++;
    if (state.campaign.phaseIndex > previousPhase && state.campaign.phaseIndex < campaign.phases.length) addEvent(state, "Campaign phase advanced: " + campaign.phases[state.campaign.phaseIndex] + ".", "milestone", { summary: "The next set of short, medium, and long-term objectives is now active.", affectedNationIds: ["player"] });
    if (state.campaign.completedObjectives.length === campaign.objectives.length) {
      state.campaign.status = "victory";
      state.campaign.phaseIndex = campaign.phases.length;
      state.status = "victory";
      if (!state.achievements.includes("campaign-victory")) state.achievements.push("campaign-victory");
      addEvent(state, "Victory! Your nation has completed " + campaign.name + ".", "victory", { summary: "Every campaign phase and strategic objective is complete.", affectedNationIds: ["player"] });
    }
  }
  function campaignObjectiveValue(state, objective) {
    if (objective.resource) return state.resources[objective.resource];
    if (objective.buildings) return Math.max(0, Object.values(state.buildings).reduce((a, b) => a + b, 0) - state.campaign.buildingStart);
    if (objective.building) return state.buildings[objective.building] || 0;
    if (objective.relations) return Math.max(0, ...Object.values(state.rivals).map(r => r.relation));
    if (objective.technologies) return state.technologies.length;
    if (objective.turn) return state.turn;
    if (objective.stability) return state.nation.stability;
    if (objective.population) return state.nation.population;
    if (objective.treaty) return state.diplomacy.treaties.filter(t => t.kind === objective.treaty && t.status === "active").length;
    if (objective.progress) return state.campaign.progress[objective.progress] || 0;
    return 0;
  }
  function updateObjectives(state) { resolveObjectives(state); }
  function updateMarket(state, netFlow) {
    for (const resource of MARKET_RESOURCES) {
      const boundedFlow = clamp(Math.trunc(netFlow[resource] || 0), -RESOURCE_LIMIT, RESOURCE_LIMIT);
      state.market.stock[resource] = clamp(state.market.stock[resource] + boundedFlow, 0, RESOURCE_LIMIT);
      state.market.lastFlow[resource] = boundedFlow;
      const stock = state.market.stock[resource];
      const scarcity = 1.5 - stock / 800;
      // Stock is the dominant price signal. Flow adds a smaller short-term
      // adjustment so one large import turn cannot make an abundant market
      // more expensive than a genuinely depleted one.
      const demandPressure = boundedFlow < 0 ? Math.min(0.3, Math.abs(boundedFlow) / 500) : -Math.min(0.2, boundedFlow / 500);
      state.market.prices[resource] = Math.round(clamp(state.market.basePrices[resource] * (scarcity + demandPressure), 1, 20) * 100) / 100;
    }
  }
  function rivalTrade(state, rival, resource, target, worldFlow) {
    const stock = rival.resources[resource], price = state.market.prices[resource];
    const available = clamp(state.market.stock[resource] + worldFlow[resource], 0, RESOURCE_LIMIT);
    if (stock < target && available > 0) {
      const quantity = Math.min(20, target - stock, available, Math.floor(rival.resources.credits / price));
      if (quantity > 0) {
        rival.resources[resource] += quantity;
        rival.resources.credits = Math.max(0, rival.resources.credits - Math.ceil(quantity * price));
        worldFlow[resource] -= quantity;
        rival.stance = "Importing " + resource;
        rival.activity = "Bought " + quantity + " " + resource + " from the regional market";
        if (price <= state.market.basePrices[resource]) { rival.relation = clamp(rival.relation + 1, -100, 100); rememberRival(rival, state.turn, "fair-market", "Affordable " + resource + " imports eased regional pressure", 1); }
        else if (price >= state.market.basePrices[resource] * 1.5) { rival.relation = clamp(rival.relation - 1, -100, 100); rememberRival(rival, state.turn, "price-pressure", "High " + resource + " prices strained the relationship", -1); }
        return "import";
      }
    } else if (stock > target + 30) {
      const marketCapacity = Math.max(0, RESOURCE_LIMIT - state.market.stock[resource] - Math.max(0, worldFlow[resource]));
      const quantity = Math.min(16, stock - target - 15, marketCapacity);
      if (quantity <= 0) return "steady";
      rival.resources[resource] -= quantity;
      rival.resources.credits = Math.min(RESOURCE_LIMIT, rival.resources.credits + Math.floor(quantity * price));
      worldFlow[resource] += quantity;
      rival.stance = "Exporting " + resource;
        rival.activity = "Sold " + quantity + " " + resource + " into the regional market";
      return "export";
    }
    return "steady";
  }
  function rivalTechnologyChoice(rival) {
    const priorities = [];
    if (rival.traits.includes("industry")) priorities.push("manufacturing", "industry", "energy", "extraction");
    if (rival.traits.includes("agriculture")) priorities.push("agriculture", "medicine", "governance", "logistics", "urbanism");
    if (rival.traits.includes("research")) priorities.push("agriculture", "industry", "energy", "manufacturing", "medicine", "governance", "commerce", "extraction", "logistics", "urbanism");
    if (rival.traits.includes("security")) priorities.push("energy", "governance", "industry", "urbanism");
    if (rival.traits.includes("commerce")) priorities.push("commerce", "industry", "agriculture", "logistics", "extraction");
    return [...new Set(priorities)].map(id => [id, TECHNOLOGIES[id]])
      .find(([id, technology]) => technology && !rival.technologies.includes(id) &&
        (id !== "manufacturing" || rival.buildings.factory > 0) &&
        (technology.requires || []).every(required => rival.technologies.includes(required)) && rival.resources.science >= technology.cost);
  }
  function rememberRival(rival, turn, kind, text, relationDelta = 0) {
    const signedDelta = Number.isFinite(Number(relationDelta)) ? Math.max(-200, Math.min(200, Math.trunc(Number(relationDelta)))) : 0;
    rival.memory.unshift({ turn, kind: String(kind).slice(0, 32), text: String(text).slice(0, 180), relationDelta: signedDelta });
    rival.memory = rival.memory.slice(0, 30);
  }
  function planRival(state, rival, foodNeed, foodTarget) {
    const current = rival.plan;
    const currentComplete = current && (current.action === "build"
      ? rival.buildings[current.target] >= current.targetLevel
      : rival.technologies.includes(current.target));
    const urgentFood = rival.resources.food < foodNeed + 8;
    const urgentPower = rival.resources.power < 3 && rival.buildings.power === 0;
    if (current && !currentComplete && state.turn <= current.reviewTurn && !urgentFood && !urgentPower) return current;
    const candidates = [];
    const addBuild = (building, score, reason) => {
      if (score > 0 && rival.buildings[building] < 10_000) candidates.push({ action: "build", target: building, targetLevel: rival.buildings[building] + 1, score, reason });
    };
    if (rival.resources.food < foodNeed + 8) addBuild("farm", 110, "Prevent food shortage and unrest");
    else if (rival.resources.food < foodTarget) addBuild("farm", 82, "Rebuild the strategic food reserve");
    else if (rival.traits.includes("agriculture") && rival.buildings.farm < 5) addBuild("farm", 43, "Use the agricultural specialization");
    if (rival.resources.ore < 12) addBuild("mine", 100, "Secure ore for industry");
    else if (rival.resources.ore < 24) addBuild("mine", 78, "Reduce dependence on scarce ore imports");
    else if (rival.traits.includes("expansionist") && rival.buildings.mine < 6) addBuild("mine", 48 + Math.round(rival.riskTolerance * 10), "Expand strategic mineral reserves");
    const energyTarget = Math.ceil(rival.population / 8) + (rival.buildings.factory || 0) * 2;
    if (rival.resources.power < 3) addBuild("power", 100, "Restore energy supply");
    else if (rival.resources.power < energyTarget) addBuild("power", 80, "Protect industry from energy shortages");
    else if (rival.traits.includes("security") && rival.buildings.power < 3) addBuild("power", 42, "Strengthen defensive energy reserves");
    if (rival.resources.materials < 20) addBuild("workshop", 95, "Restore construction and manufacturing inputs");
    else if (rival.resources.materials < 35) addBuild("workshop", 77, "Rebuild construction material reserves");
    else if (rival.traits.includes("industry") && rival.buildings.workshop < 5) addBuild("workshop", 38, "Expand domestic materials processing");
    if (rival.traits.includes("industry") && rival.resources.ore >= 3 && rival.buildings.factory < 5) addBuild("factory", 52 + Math.round(rival.riskTolerance * 12), "Develop the industrial specialization");
    if (rival.traits.includes("research") && rival.buildings.academy < 4) addBuild("academy", rival.buildings.academy === 0 ? 72 : 40, "Build long-term research capacity");
    if ((rival.traits.includes("commerce") || rival.traits.includes("diplomacy")) && rival.buildings.market < 5) addBuild("market", 40, "Expand regional trade capacity");
    if (rival.population >= 150 && rival.resources.food >= foodTarget && rival.buildings.transport < 8) addBuild("transport", 62, "Lower future food demand through logistics");
    const technology = rivalTechnologyChoice(rival);
    if (technology) candidates.push({ action: "research", target: technology[0], score: rival.traits.includes("research") ? 76 : 55, reason: "Convert accumulated science into a lasting advantage" });
    candidates.sort((a, b) => b.score - a.score || a.target.localeCompare(b.target));
    const chosen = candidates[0];
    if (!chosen) { rival.plan = null; return null; }
    const { score, ...plan } = chosen;
    rival.plan = { ...plan, createdTurn: state.turn, reviewTurn: state.turn + 3 };
    rememberRival(rival, state.turn, "plan", "Plan: " + plan.reason + " (review turn " + (state.turn + 3) + ")");
    return rival.plan;
  }
  function executeRivalPlan(state, rival, plan) {
    if (!plan) return false;
    if (plan.action === "build") {
      const building = BUILDINGS[plan.target];
      if (!building || rival.buildings[plan.target] >= plan.targetLevel) return false;
      if (Object.entries(building.cost).some(([resource, cost]) => rival.resources[resource] < cost)) {
        rival.stance = "Stockpiling for " + building.name;
        rival.activity = "Saving materials and credits for " + building.name;
        return true;
      }
      for (const [resource, cost] of Object.entries(building.cost)) rival.resources[resource] -= cost;
      rival.buildings[plan.target]++;
      rival.stance = "Investing in " + building.name.toLowerCase();
      rival.activity = "Built " + building.name + " to advance its long-term plan";
      rememberRival(rival, state.turn, "investment", rival.activity);
      return true;
    }
    const technology = TECHNOLOGIES[plan.target];
    if (!technology || rival.technologies.includes(plan.target)) return false;
    if (rival.resources.science < technology.cost) {
      rival.stance = "Saving science for " + technology.name;
      rival.activity = "Accumulating science for " + technology.name;
      return true;
    }
    rival.resources.science -= technology.cost;
    rival.technologies.push(plan.target);
    if (plan.target === "governance") rival.stability = Math.min(100, rival.stability + 10);
    rival.stance = "Advancing " + technology.name;
    rival.activity = "Researched " + technology.name;
    rememberRival(rival, state.turn, "research", rival.activity);
    return true;
  }
  function developRivals(state, worldFlow) {
    for (const rival of Object.values(state.rivals)) {
      const selectedDesign = selectRivalDesign(state, rival);
      const designEffect = selectedDesign ? creatorEffectFor(selectedDesign.design.category, creatorProgress(state, selectedDesign.design.creatorId).level) : null;
      let successfulDesignUse = false;
      const industry = industrialOutput(rival.resources, rival.buildings, rival.technologies, rival.population), output = industry.production;
      const normalPopulationCap = Math.min(RESOURCE_LIMIT, 250 + safeInt(rival.buildings.housing, 0, 10_000) * 50 + (rival.technologies.includes("medicine") ? 100 : 0));
      if (designEffect?.production) for (const [resource, amount] of Object.entries(designEffect.production)) {
        if (rival.resources[resource] < RESOURCE_LIMIT) successfulDesignUse = true;
        output[resource] = Math.min(RESOURCE_LIMIT, output[resource] + amount);
      }
      if (worldEventActiveThisTurn(state, "industrial_revolution")) output.goods = Math.floor(output.goods * 1.3);
      for (const resource of ["food", "materials", "ore", "goods", "science", "power"]) {
        rival.resources[resource] = clamp(rival.resources[resource] + output[resource], 0, RESOURCE_LIMIT);
      }
      rival.resources.materials = Math.max(0, rival.resources.materials - industry.inputs.materials);
      rival.resources.ore = Math.max(0, rival.resources.ore - industry.inputs.ore);
      rival.resources.power = Math.max(0, rival.resources.power - industry.inputs.power);
      const controlledTerritories = (state.world?.territories || []).filter(territory => territory.owner === rival.id).length;
      rival.resources.influence = clamp(rival.resources.influence + controlledTerritories, 0, RESOURCE_LIMIT);
      const rivalIncome = output.credits + Math.floor(rival.population / 20) + controlledTerritories * 2;
      rival.resources.credits = Math.min(RESOURCE_LIMIT, rival.resources.credits + (worldEventActiveThisTurn(state, "financial_crisis") ? Math.floor(rivalIncome * 0.75) : rivalIncome));
      for (const resource of MARKET_RESOURCES) worldFlow[resource] += output[resource] - (industry.inputs[resource] || 0);
      const foodNeed = Math.ceil(rival.population / (12 + Math.min(8, output.logistics)));
      const foodTarget = Math.ceil(rival.population * 1.2);
      const foodTradeTarget = worldEventActiveThisTurn(state, "food_shortage") && rival.traits.includes("agriculture") ? Math.floor(foodTarget * 0.72) : foodTarget;
      const powerTradeTarget = Math.ceil(rival.population / 8) + (worldEventActiveThisTurn(state, "energy_crisis") && (rival.traits.includes("industry") || rival.traits.includes("security")) ? 8 : 0);
      const tradeTargets = { food: Math.max(foodNeed + 8, foodTradeTarget), materials: 55, ore: 32, goods: 24, power: powerTradeTarget };
      if (worldEventActiveThisTurn(state, "trade_disruption") && rival.traits.includes("commerce")) { tradeTargets.materials = 70; tradeTargets.goods = 40; }
      let importedFood = false, traded = false;
      for (const resource of MARKET_RESOURCES) {
        const result = rivalTrade(state, rival, resource, tradeTargets[resource], worldFlow);
        if (result !== "steady") traded = true;
        if (resource === "food" && result === "import") importedFood = true;
      }
      rival.resources.food -= foodNeed;
      worldFlow.food -= foodNeed;
      if (rival.resources.food < 0) {
        rival.resources.food = 0;
        rival.stability = Math.max(0, rival.stability - 7);
        rival.population = Math.max(10, rival.population - 3);
      } else {
        rival.stability = Math.min(100, rival.stability + 1);
        if (rival.resources.food > 25 && rival.stability > 50) {
          const previousPopulation = rival.population;
          rival.population = Math.min(normalPopulationCap + (designEffect?.capacity || 0), rival.population + 1 + (rival.technologies.includes("medicine") ? 1 : 0) + Math.floor((rival.buildings.housing || 0) / 2));
      if (designEffect?.capacity && previousPopulation <= normalPopulationCap && rival.population > normalPopulationCap) successfulDesignUse = true;
        }
      }
      if (designEffect?.stability) {
        if (rival.stability < 100) successfulDesignUse = true;
        rival.stability = Math.min(100, rival.stability + designEffect.stability);
      }
      if (designEffect?.influence) {
        if (rival.resources.influence < RESOURCE_LIMIT) successfulDesignUse = true;
        rival.resources.influence = Math.min(RESOURCE_LIMIT, rival.resources.influence + designEffect.influence);
      }
      if (selectedDesign) {
        if (successfulDesignUse) completeCreatorUse(state, selectedDesign.adoption, selectedDesign.demand.score);
        else { selectedDesign.adoption.lastUsedTurn = state.turn; selectedDesign.adoption.usageTurns = Math.min(RESOURCE_LIMIT, selectedDesign.adoption.usageTurns + 1); }
      }
      const plan = planRival(state, rival, foodNeed, foodTarget);
      const executedPlan = executeRivalPlan(state, rival, plan);
      const rememberedConflict = rival.memory.some(m => m.kind === "player-conflict" && state.turn - m.turn < 24);
      if (!executedPlan && rival.traits.includes("diplomacy") && rival.resources.influence >= 5 && !rememberedConflict && rival.relation >= 65 && !state.diplomacy.treaties.some(t => t.rivalId === rival.id && t.kind === "alliance" && t.status === "active") && nextRandom(state) > (0.82 - rival.riskTolerance * 0.18)) {
        rival.resources.influence -= 5;
        state.diplomacy.treaties.push({ id: rival.id + ":alliance", rivalId: rival.id, kind: "alliance", status: "active", startedTurn: state.turn, duration: 12 });
        rival.treaties.push("alliance"); rival.stance = "Proposing regional alliance";
        rival.activity = "Formed a strategic alliance";
        rememberRival(rival, state.turn, "alliance", "Formed a strategic alliance with the player");
        addEvent(state, rival.name + " proposed a strategic alliance.", "diplomacy");
      } else if (!executedPlan) {
        rival.stance = rival.traits.includes("diplomacy") ? "Building partnerships" : rival.traits.includes("security") ? "Guarding borders" : "Developing at home";
        if (!traded) rival.activity = importedFood ? "Secured food imports" : "Maintained reserves and current industries";
      }
      if (importedFood && rival.stability < 60) rival.stability = Math.min(100, rival.stability + 2);
      if (rival.stability < 25) rival.stance = "Facing unrest";
    }
  }
  function advanceTurn(state) {
    if (state.status !== "playing") throw new Error("This campaign has ended.");
    if (state.turn >= 10_000_000) throw new Error("Turn limit reached.");
    autoResolvePendingWorldEvents(state);
    if (state.status !== "playing") return state;
    syncNationalPopulation(state);
    state.turn++;
    updateCitizens(state);
    updateRemoteCitizens(state);
    const passengerTransport = processPassengerRoutes(state);
    state.creatorEconomy.royaltyTurn = state.turn;
    state.creatorEconomy.lastTurnRoyalties = 0;
    state.world.activeEvents = state.world.activeEvents.filter(event => event.status === "pending" || event.remainingTurns > 0);
    for (const treaty of state.diplomacy.treaties) {
      if (treaty.status === "active" && state.turn - treaty.startedTurn >= treaty.duration) {
        treaty.status = "expired";
        addEvent(state, treaty.kind + " agreement with " + state.rivals[treaty.rivalId].name + " expired.", "diplomacy");
      }
    }
    const flow = Object.fromEntries(MARKET_RESOURCES.map(key => [key, 0]));
    applyOngoingWorldEvents(state, flow);
    const creator = creatorEffects(state);
    const districts = districtEffects(state);
    const military = militaryEffects(state);
    const employment = employmentSnapshot(state);
    const homeTerritory = state.world.territories.find(territory => territory.id === "home");
    const homePopulation = homeTerritory?.population ?? state.nation.population;
    const civilianHomePopulation = Math.max(0, homePopulation - (homeTerritory?.garrison || 0) * GARRISON_MANPOWER_PER_UNIT);
    const unplaced = unplacedBuildingLevels(state);
    const baseOutput = productionFor(unplaced, state.technologies);
    const homeJobs = workforceFor(state.buildings);
    const jobs = homeJobs + districts.workforce + military.manpower;
    const employed = Math.min(homeJobs, civilianHomePopulation) + districts.employed + military.manpower;
    const staffing = homeJobs > 0 ? Math.min(1, civilianHomePopulation / homeJobs) : 1;
    const renewablePower = worldEventActiveThisTurn(state, "energy_crisis") ? 0 : RENEWABLE_POWER_OUTPUT.wind + RENEWABLE_POWER_OUTPUT.solar;
    const industry = industrialOutput({ ...state.resources,
      materials: clamp(state.resources.materials + Math.floor(baseOutput.materials * staffing), 0, RESOURCE_LIMIT),
      ore: clamp(state.resources.ore + Math.floor(baseOutput.ore * staffing), 0, RESOURCE_LIMIT),
      power: clamp(state.resources.power + Math.floor(baseOutput.power * staffing) + renewablePower, 0, RESOURCE_LIMIT)
    }, unplaced, state.technologies, civilianHomePopulation, homeJobs);
    const roads = roadEffects(state);
    const resourceSites = resourceSiteEffects(state, true);
    const homeInventory = { ...state.resources };
    for (const resource of RESOURCE_KEYS) {
      homeInventory[resource] = clamp((homeInventory[resource] || 0) + (industry.production[resource] || 0) +
        (resourceSites[resource] || 0) + (resource === "power" ? renewablePower : 0), 0, RESOURCE_LIMIT);
    }
    for (const [resource, amount] of Object.entries(industry.inputs)) homeInventory[resource] = Math.max(0, (homeInventory[resource] || 0) - amount);
    const facilityPlan = facilityProductionPlan(state, homeInventory, true, employment);
    const output = industry.production;
    output.power += renewablePower;
    for (const [resource, amount] of Object.entries(creator.production)) output[resource] += amount;
    for (const [resource, amount] of Object.entries(districts.production)) output[resource] += amount;
    output.logistics += roads.logistics;
    for (const [resource, amount] of Object.entries(roads.production)) output[resource] += amount;
    for (const [resource, amount] of Object.entries(resourceSites)) output[resource] += amount;
    for (const [resource, amount] of Object.entries(facilityPlan.production)) output[resource] += amount;
    for (const [resource, amount] of Object.entries(facilityPlan.inputs)) industry.inputs[resource] = (industry.inputs[resource] || 0) + amount;
    processRivalResourceSites(state);
    processRivalFacilities(state);
    const shipping = processShippingRoutes(state);
    for (const [resource, amount] of Object.entries(shipping.production)) output[resource] += amount;
    output.logistics += shipping.activeRoutes + passengerTransport.activeRoutes;
    const territorialOutput = territoryEffects(state);
    output.credits += territorialOutput.credits;
    if (worldEventActiveThisTurn(state, "industrial_revolution")) output.goods = Math.floor(output.goods * 1.3);
    for (const resource of ["food", "materials", "ore", "goods", "science", "power"]) {
      state.resources[resource] = clamp(state.resources[resource] + output[resource], 0, RESOURCE_LIMIT);
    }
    state.resources.materials = Math.max(0, state.resources.materials - industry.inputs.materials);
    state.resources.ore = Math.max(0, state.resources.ore - industry.inputs.ore);
    state.resources.power = Math.max(0, state.resources.power - industry.inputs.power);
    const activeTreaties = state.diplomacy.treaties.filter(t => t.status === "active");
    const taxIncome = Math.floor(state.nation.population / 20);
    const tradeIncome = activeTreaties.filter(t => t.kind === "trade").length * 5;
    let income = clamp(output.credits + taxIncome + tradeIncome, 0, RESOURCE_LIMIT);
    if (worldEventActiveThisTurn(state, "financial_crisis")) income = Math.floor(income * 0.75);
    state.resources.science = clamp(state.resources.science + activeTreaties.filter(t => t.kind === "research").length * 2, 0, RESOURCE_LIMIT);
    state.resources.influence = clamp(state.resources.influence + activeTreaties.filter(t => t.kind === "alliance").length + creator.influence + territorialOutput.influence, 0, RESOURCE_LIMIT);
    const civilianEmployed = Math.max(0, employed - military.manpower);
    const wageExpense = Math.ceil(civilianEmployed / 10 * (worldEventActiveThisTurn(state, "financial_crisis") ? 1.15 : 1) * (hasTech(state, "urbanism") ? 0.9 : 1)) + shipping.upkeep + passengerTransport.upkeep + military.upkeep;
    state.resources.credits = clamp(state.resources.credits + income - wageExpense, 0, RESOURCE_LIMIT);
    const previousPhase = state.economy.phase;
    let phase = previousPhase, deficitTurns = state.economy.deficitTurns, recoveryTurns = state.economy.recoveryTurns;
    const balance = income - wageExpense;
    if (balance < 0) {
      deficitTurns++;
      if (deficitTurns >= 2) phase = "recession";
      else if (phase !== "recovery") phase = "stable";
      recoveryTurns = 0;
    } else if (balance > 0) {
      deficitTurns = 0;
      if (previousPhase === "recession") { phase = "recovery"; recoveryTurns = 3; }
      else if (previousPhase === "recovery" && recoveryTurns > 0) { phase = "recovery"; recoveryTurns--; }
      else { phase = "growth"; recoveryTurns = 0; }
    } else {
      phase = "stable"; deficitTurns = 0; recoveryTurns = 0;
    }
    state.economy = { lastIncome: income, lastExpenses: wageExpense, lastBalance: balance,
      workforce: jobs, employed, requiredJobs: Math.ceil(state.nation.population / 10), production: output, consumption: { food: 0, ...industry.inputs }, phase, deficitTurns, recoveryTurns };
    if (phase !== previousPhase) addEvent(state, "The national economy entered a period of " + phase + ".", "economy");
    for (const resource of MARKET_RESOURCES) flow[resource] += output[resource] - (industry.inputs[resource] || 0);
    let foodNeed = Math.ceil(state.nation.population / (12 + Math.min(8, output.logistics)));
    if (state.world.activeEvents.some(event => event.key === "food_shortage" && event.status === "active" && event.choiceId === "ration" && (event.remainingTurns > 0 || event.lastAppliedTurn === state.turn))) foodNeed = Math.ceil(foodNeed * 0.75);
    state.economy.consumption.food = foodNeed;
    state.resources.food -= foodNeed;
    flow.food -= foodNeed;
    let populationGrowthAllowed = false;
    if (state.resources.food < 0) {
      state.resources.food = 0;
      state.nation.stability = Math.max(0, state.nation.stability - 10);
      reducePlayerPopulation(state, 5);
      addEvent(state, "Food shortages caused unrest and population loss across the nation.", "crisis");
    } else {
      state.nation.stability = Math.min(100, state.nation.stability + (employed >= Math.ceil(state.nation.population / 10) ? (hasTech(state, "governance") ? 2 : 1) : 0));
      populationGrowthAllowed = state.resources.food > foodNeed * 3 && state.nation.stability >= 45 && phase !== "recession" && employed >= Math.ceil(state.nation.population / 10);
      if (populationGrowthAllowed) {
        const home = state.world.territories.find(territory => territory.id === "home");
        if (home) {
          const populationCap = Math.min(RESOURCE_LIMIT, 250 + (state.buildings.housing || 0) * 50 +
            (hasTech(state, "medicine") ? 100 : 0) + creator.capacity + districts.populationGrowth * 50);
          home.population = Math.min(populationCap, home.population + 2 + (hasTech(state, "medicine") ? 1 : 0) +
            Math.floor((state.buildings.housing || 0) / 2) + districts.populationGrowth);
        }
      }
    }
    if (populationGrowthAllowed) {
      for (const territory of state.world.territories || []) {
        if (territory.id === "home" || territory.owner !== "player") continue;
        const growth = districts.regionalGrowth[territory.id] || 0;
        if (growth > 0) {
          const cap = Math.min(RESOURCE_LIMIT, 120 + growth * 50 + (hasTech(state, "medicine") ? 100 : 0));
          territory.population = Math.min(cap, territory.population + growth);
        }
      }
    }
    syncNationalPopulation(state);
    state.economy.requiredJobs = Math.ceil(state.nation.population / 10);
    if (employed < Math.ceil(state.nation.population / 10)) state.nation.stability = Math.max(0, state.nation.stability - 1);
    if (phase === "recession") state.nation.stability = Math.max(0, state.nation.stability - 2);
    else if (phase === "recovery") state.nation.stability = Math.min(100, state.nation.stability + 1);
    state.nation.stability = Math.min(100, state.nation.stability + creator.stability);
    if (state.resources.power < state.nation.population / 10) state.nation.stability = Math.max(0, state.nation.stability - 2);
    const royaltiesBeforeRivals = state.creatorEconomy.lastTurnRoyalties;
    developRivals(state, flow);
    expandRivals(state);
    developRivalTerritories(state);
    planRivalCounterattacks(state);
    developRivalMilitary(state);
    const creatorRoyalties = state.creatorEconomy.lastTurnRoyalties - royaltiesBeforeRivals;
    if (creatorRoyalties > 0) {
      state.economy.lastIncome = Math.min(RESOURCE_LIMIT, state.economy.lastIncome + creatorRoyalties);
      state.economy.lastBalance = Math.min(RESOURCE_LIMIT, state.economy.lastBalance + creatorRoyalties);
    }
    for (const conflict of state.diplomacy.conflicts) {
      if (conflict.status !== "active") continue;
      const rival = state.rivals[conflict.rivalId];
      const initiator = conflict.initiator === "rival" ? "rival" : "player";
      const homeTerritory = (state.world.territories || []).find(territory => territory.id === "home");
      const targetTerritory = conflict.targetTerritoryId
        ? (state.world.territories || []).find(territory => territory.id === conflict.targetTerritoryId)
        : null;
      const targetDefense = targetTerritory ? territoryDefenseStrength(targetTerritory) : 0;
      const playerStrength = initiator === "rival"
        ? Math.max(1, state.resources.power + (state.buildings.power || 0) * 12 +
          state.technologies.length * 5 + (targetTerritory?.owner === "player" ? targetDefense : 0))
        : Math.max(1, state.resources.power + (state.buildings.power || 0) * 12 +
          state.technologies.length * 5 + (homeTerritory?.garrison || 0) * 8);
      const rivalStrength = initiator === "rival"
        ? Math.max(1, rival.resources.power + (rival.buildings.power || 0) * 12 +
          rival.technologies.length * 5 + (conflict.assaultGarrison || 0) * 8)
        : Math.max(1, rival.resources.power + (rival.buildings.power || 0) * 12 +
          rival.technologies.length * 5 + (targetTerritory?.owner === rival.id ? targetDefense : 0));
      conflict.playerScore += playerStrength;
      conflict.rivalScore += rivalStrength;
      state.resources.power = Math.max(0, state.resources.power - 2);
      if (initiator === "rival") {
        state.nation.stability = Math.max(0, state.nation.stability - 3);
        rival.stability = Math.max(0, rival.stability - 2);
      } else {
        state.nation.stability = Math.max(0, state.nation.stability - 2);
        rival.stability = Math.max(0, rival.stability - 3);
      }
      if (state.turn - conflict.startedTurn >= 3 || state.nation.stability < 30 || rival.stability < 30) {
        conflict.status = "resolved";
        conflict.endedTurn = state.turn;
        const attackerWon = initiator === "rival"
          ? conflict.rivalScore > conflict.playerScore
          : conflict.playerScore >= conflict.rivalScore;
        if (initiator === "player") {
          if (attackerWon) {
            state.resources.credits = Math.min(RESOURCE_LIMIT, state.resources.credits + 30);
            rival.relation = -65;
            addEvent(state, "Your forces prevailed over " + rival.name + "; a settlement brings 30 credits.", "conflict");
            if (conflict.targetTerritoryId) {
              const captured = (state.world.territories || []).find(territory => territory.id === conflict.targetTerritoryId);
              if (captured && captured.owner === rival.id) {
                const populationTransferred = Math.min(captured.population, Math.max(0, rival.population - 1));
                captured.population = populationTransferred;
                rival.population = Math.max(1, rival.population - populationTransferred);
                const retreatingForce = Math.min(6, Math.max(captured.garrison > 0 ? 1 : 0,
                  Math.floor(captured.garrison / 2) + (captured.harborLevel > 0 ? 1 : 0)));
                captured.garrison = Math.max(0, captured.garrison - retreatingForce);
                captured.counterattackForce = retreatingForce;
                captured.lastLostOwnerId = rival.id;
                captured.lastLostTurn = state.turn;
                captured.counterattackStatus = retreatingForce > 0 ? "available" : "unavailable";
                captured.owner = "player";
                clearEmploymentForTerritory(state, captured.id);
                const capturedFacilityCount = transferRivalFacilitiesToPlayer(state, captured.id);
                if (capturedFacilityCount) addEvent(state, capturedFacilityCount + " rival economic facilities transferred to your construction roster.", "economy");
                captured.claimedTurn = state.turn;
                captured.development = Math.min(100, captured.development + 5);
                for (const route of state.world.shippingRoutes || []) {
                  if (route.sourceId === captured.id || route.destinationId === captured.id) route.status = "paused";
                }
                syncNationalPopulation(state);
                addEvent(state, "Territorial victory: " + captured.name + " is now part of " + state.nation.name + ". " +
                  (retreatingForce ? retreatingForce + " former garrison unit" + (retreatingForce === 1 ? " escaped by sea; the rival may attempt one counterattack." : "s escaped by sea; the rival may attempt one counterattack.") : "The former garrison did not escape.") +
                  " Its residents, harbor, stockpile and infrastructure transferred with the island.", "milestone");
                rememberRival(rival, state.turn, "territory-lost", "Lost " + captured.name + " after a territorial campaign", -15);
              }
            }
          } else {
            state.resources.credits = Math.max(0, state.resources.credits - 30);
            state.nation.stability = Math.max(0, state.nation.stability - 12);
            rival.relation = -15;
            addEvent(state, rival.name + " prevailed. Your treasury and stability suffered.", "conflict");
          }
        } else {
          const defendedTerritory = targetTerritory && targetTerritory.owner === "player" ? targetTerritory : null;
          if (attackerWon && defendedTerritory) {
            state.resources.credits = Math.max(0, state.resources.credits - 30);
            state.nation.stability = Math.max(0, state.nation.stability - 12);
            const populationTransferred = Math.min(defendedTerritory.population, Math.max(0, state.nation.population - 1));
            defendedTerritory.population = populationTransferred;
            rival.population = Math.min(RESOURCE_LIMIT, rival.population + populationTransferred);
            clearEmploymentForTerritory(state, defendedTerritory.id);
            defendedTerritory.owner = rival.id;
            defendedTerritory.claimedTurn = state.turn;
            defendedTerritory.lastLostOwnerId = "player";
            defendedTerritory.lastLostTurn = state.turn;
            defendedTerritory.counterattackStatus = "retaken";
            defendedTerritory.counterattackForce = 0;
            defendedTerritory.garrison = Math.min(garrisonCapacity(defendedTerritory),
              Math.max(1, Math.floor((conflict.assaultGarrison || 1) / 2)));
            for (const route of state.world.shippingRoutes || []) {
              if (route.sourceId === defendedTerritory.id || route.destinationId === defendedTerritory.id) route.status = "paused";
            }
            for (const route of state.world.passengerRoutes || []) {
              if (route.sourceId !== defendedTerritory.id && route.destinationId !== defendedTerritory.id) continue;
              route.status = "paused";
              if (route.inTransit) {
                const source = state.world.territories.find(territory => territory.id === route.sourceId);
                const destination = state.world.territories.find(territory => territory.id === route.destinationId);
                if (source?.owner === "player") route.inTransit.returning = true;
                else if (destination?.owner === "player") route.inTransit.returning = false;
              }
            }
            syncNationalPopulation(state);
            rival.relation = -65;
            rival.stance = "Recovered lost territory";
            addEvent(state, rival.name + " retook " + defendedTerritory.name + " in a counterattack. " +
              populationTransferred + " residents returned to its national population; shipping lanes paused with cargo preserved.", "conflict");
            rememberRival(rival, state.turn, "territory-retaken", "Retook " + defendedTerritory.name + " in a counterattack");
          } else if (defendedTerritory) {
            defendedTerritory.counterattackStatus = "repelled";
            defendedTerritory.counterattackForce = 0;
            rival.relation = -65;
            rival.stance = "Counterattack repelled";
            addEvent(state, "Your garrison and island defenses repelled " + rival.name + " at " + defendedTerritory.name + ".", "milestone");
            rememberRival(rival, state.turn, "counterattack-repelled", "Failed to retake " + defendedTerritory.name);
          }
        }
      }
    }
    if (nextRandom(state) < 0.22 && !state.world.activeEvents.some(event => event.status === "pending")) {
      const eventKeys = Object.keys(WORLD_EVENT_CATALOG);
      createWorldEvent(state, eventKeys[Math.floor(nextRandom(state) * eventKeys.length)], flow);
    }
    updateMarket(state, flow);
    state.world.activeEvents = state.world.activeEvents.filter(event => event.status === "pending" || event.remainingTurns > 0);
    if (state.nation.stability === 0 || state.nation.population <= 10) {
      state.status = "defeat";
      state.campaign.status = "defeat";
      addEvent(state, "Defeat. Your civilization could not recover from its crisis.", "defeat");
    }
    resolveObjectives(state);
    return state;
  }
  function worldIntelligence(state) {
    const assess = (id, nation, resources, buildings, technologies, relation) => {
      const population = Math.max(1, safeInt(nation.population, 1, RESOURCE_LIMIT));
      const food = Math.max(0, safeInt(resources.food, 0, RESOURCE_LIMIT));
      const power = Math.max(0, safeInt(resources.power, 0, RESOURCE_LIMIT));
      const credits = Math.max(0, safeInt(resources.credits, 0, RESOURCE_LIMIT));
      const science = Math.max(0, safeInt(resources.science, 0, RESOURCE_LIMIT));
      const infrastructure = Object.values(buildings).reduce((sum, value) => sum + safeInt(value, 0, 10_000), 0);
      const foodRunway = Math.round(food / Math.max(1, Math.ceil(population / 12)) * 10) / 10;
      const powerCoverage = Math.round(power / Math.max(1, population / 10) * 100);
      const score = Math.round(Math.log1p(population) * 8 + Math.log1p(credits) * 5 + Math.log1p(science) * 3 + infrastructure * 1.5 + technologies.length * 4 + Math.min(30, foodRunway * 3) + Math.min(20, powerCoverage / 5));
      const risks = [];
      if (foodRunway < 2) risks.push("critical food reserves"); else if (foodRunway < 5) risks.push("low food reserves");
      if (powerCoverage < 100) risks.push("power deficit");
      if (nation.stability !== undefined && nation.stability < 45) risks.push("political instability");
      if (relation !== null && relation <= -25) risks.push("hostile relations");
      return { id, population, food, foodRunway, powerCoverage, credits, science, infrastructure, technologies: technologies.length, stability: nation.stability ?? null, relation, score, risks };
    };
    const player = assess("player", state.nation, state.resources, state.buildings, state.technologies, null);
    const rivals = Object.values(state.rivals).map(r => ({ ...assess(r.id, r, r.resources, r.buildings, r.technologies, r.relation), name: r.name, stance: r.stance || "Developing", activity: r.activity || "No recent activity", intent: r.plan ? { action: r.plan.action, target: r.plan.target, reason: r.plan.reason, reviewTurn: r.plan.reviewTurn } : null, traits: (r.traits || []).slice(0, 4) }));
    const rankings = [{ ...player, name: state.nation.name }, ...rivals].sort((a, b) => b.score - a.score);
    const threats = rivals.filter(r => r.relation <= -25 || state.diplomacy.conflicts.some(c => c.rivalId === r.id && c.status === "active")).sort((a, b) => a.relation - b.relation || b.score - a.score);
    return { turn: state.turn, regionalPower: rankings.map((r, index) => ({ id: r.id, name: r.name, rank: index + 1, score: r.score, relation: r.relation, risks: r.risks })), player: { ...player, rank: rankings.findIndex(r => r.id === "player") + 1 }, rivals: rivals.sort((a, b) => b.score - a.score), threats: threats.map(r => ({ id: r.id, name: r.name, relation: r.relation, risks: r.risks })), regionalAverageStability: Math.round(([state.nation, ...Object.values(state.rivals)].reduce((sum, n) => sum + (n.stability || 0), 0) / (Object.keys(state.rivals).length + 1))) };
  }

  function exportSave(state) { return JSON.stringify(validateSave(state), null, 2); }

  function loadWithRecovery(storage, primaryKey = "kingmaker_save_v1", backupKey = "kingmaker_save_recovery") {
    let primaryError = false;
    try {
      const primary = storage.getItem(primaryKey);
      if (primary) return { state: migrateSave(JSON.parse(primary)), recovered: false, primaryError: false };
    } catch (_) {
      primaryError = true;
    }
    try {
      const backup = storage.getItem(backupKey);
      if (backup) return { state: migrateSave(JSON.parse(backup)), recovered: true, primaryError };
    } catch (_) {
      // A damaged recovery copy must never prevent a fresh campaign.
    }
    return { state: null, recovered: false, primaryError };
  }

  function saveWithRecovery(storage, state, primaryKey = "kingmaker_save_v1", backupKey = "kingmaker_save_recovery") {
    const serialized = JSON.stringify(validateSave(state));
    const prior = storage.getItem(primaryKey);
    if (prior) {
      try {
        migrateSave(JSON.parse(prior));
        storage.setItem(backupKey, prior);
      } catch (_) {
        // Keep the existing recovery copy when the primary save is damaged.
      }
    }
    storage.setItem(primaryKey, serialized);
    return serialized;
  }

  return {
    SAVE_VERSION, RESOURCE_LIMIT, RESOURCE_SITE_COST, RESOURCE_SITE_OUTPUT, RESOURCE_SITE_TYPES, SHIPPING_RESOURCES, INTERNATIONAL_TRADE_RESOURCES, INTERNATIONAL_TRADE_TARIFFS, STOCKPILE_LIMIT, PASSENGER_ROUTE_COST, PASSENGER_ROUTE_LIMIT, PASSENGER_ROUTE_UPKEEP, RENEWABLE_POWER_OUTPUT, GARRISON_RECRUIT_COST, MILITARY_UPKEEP_PER_UNIT, GARRISON_MANPOWER_PER_UNIT, MAX_FORTIFICATION_LEVEL, BUILDINGS, TECHNOLOGIES, CAMPAIGNS, RIVAL_FACILITY_TYPES, CREATOR_EFFECTS, CREATOR_COMMISSION_COST, MAX_COMMISSIONED_CREATIONS,
    MAX_CREATOR_PUBLICATIONS, MAX_CREATOR_ROYALTY_PER_USE,
    createInitialState, generateNationProfiles, validateSave, migrateSave, createCitizens, createRemoteCitizens, updateCitizens, updateRemoteCitizens, assignCitizenDestination, completeCitizenJourney, assignRemoteCitizenDestination, completeRemoteCitizenJourney, facilityIdForPlacement, employmentSnapshot, assignCitizenEmployment, unassignCitizenEmployment, createTerritories, createResourceDeposits, createRivalFacilities, processRivalFacilities, transferRivalFacilitiesToPlayer, resourceSiteEffects, developResourceSite, setResourceSiteOperational, territoryClaimCost, claimTerritory, territoryEffects, expandRivals, developRivalTerritories, settlementProfile, processRivalResourceSites, upgradeHarbor, garrisonCapacity, fortificationCost, territoryDefenseStrength, militaryEffects, recruitGarrison, buildFortification, developRivalMilitary, planRivalCounterattacks, COUNTERATTACK_WINDOW, COUNTERATTACK_COST, createShippingRoute, createInternationalTradeRoute, shippingRouteCapacity, shippingEffects, processShippingRoutes, passengerRouteCapacity, createPassengerRoute, passengerRouteEffects, processPassengerRoutes, productionFor, build, placeWorldBuilding, setFacilityOperational, setFacilityPriority, placeWorldDistrict, placeWorldRoad, trade,
    research, sendGift, offerTreaty, declareConflict, makePeace, registerCreation, commissionCreation, withdrawCreation, creatorEffects, creatorEffectFor,
    creatorProgress, creatorProfiles, creatorDemand, districtEffects, roadEffects, nationalPopulationFor, syncNationalPopulation,
    deleteCreation, advanceTurn, resolveWorldEvent, worldEventInfo, campaignObjectiveValue,
    exportSave, saveWithRecovery, loadWithRecovery, economicSnapshot, workforceFor, addEvent, hasTech, worldIntelligence
  };
});
