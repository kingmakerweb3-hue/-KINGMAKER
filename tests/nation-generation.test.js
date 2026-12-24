const test = require("node:test");
const assert = require("node:assert/strict");
const Engine = require("../src/engine.js");

test("procedural nation identities are deterministic, unique and integrated into new campaigns", () => {
  const first = Engine.generateNationProfiles(20261221);
  const repeat = Engine.generateNationProfiles(20261221);
  const alternate = Engine.generateNationProfiles(20261222);

  assert.deepEqual(first, repeat);
  assert.equal(first.length, 6);
  assert.equal(new Set(first.map(profile => profile.id)).size, 6);
  assert.equal(new Set(first.map(profile => profile.name)).size, 6);
  assert.ok(first.every(profile => profile.name && profile.government && profile.objective));
  assert.notDeepEqual(first.map(profile => profile.name), alternate.map(profile => profile.name));

  const state = Engine.createInitialState({ seed: 20261221, worldSize: "expanded" });
  for (const profile of first) {
    const rival = state.rivals[profile.id];
    assert.equal(rival.name, profile.name);
    assert.equal(rival.personality, profile.government);
    assert.equal(rival.longTermObjective, profile.objective);
    assert.equal(rival.economicPriority, profile.economicPriority);
  }
  const restored = Engine.migrateSave(JSON.parse(Engine.exportSave(state)));
  assert.deepEqual(restored.rivals, state.rivals);
});

test("procedural nation identities do not change stable nation IDs or economic archetypes", () => {
  const state = Engine.createInitialState({ seed: 73 });
  assert.deepEqual(Object.keys(state.rivals).sort(), [
    "aurelia", "duneward", "ironmarch", "meridian", "northreach", "solenne"
  ]);
  assert.deepEqual(Object.fromEntries(Object.entries(state.rivals).map(([id, rival]) => [id, rival.economicPriority])), {
    aurelia: "commerce", northreach: "industry", meridian: "research",
    solenne: "agriculture", ironmarch: "defense", duneward: "extraction"
  });
});


test("nation profile generation scales to arbitrary template collections without ID or name collisions", () => {
  const priorities = ["commerce", "industry", "research", "agriculture", "defense", "extraction"];
  const templates = Array.from({ length: 18 }, (_, index) => ({
    id: "generated-nation-" + String(index + 1).padStart(2, "0"),
    name: "Legacy Nation " + (index + 1),
    economicPriority: priorities[index % priorities.length]
  }));

  const first = Engine.generateNationProfiles(918273, templates);
  const repeat = Engine.generateNationProfiles(918273, templates);
  const alternate = Engine.generateNationProfiles(918274, templates);

  assert.equal(first.length, templates.length);
  assert.deepEqual(first, repeat);
  assert.equal(new Set(first.map(profile => profile.id)).size, templates.length);
  assert.equal(new Set(first.map(profile => profile.name)).size, templates.length);
  assert.notDeepEqual(first.map(profile => profile.name), alternate.map(profile => profile.name));
  assert.ok(first.every((profile, index) =>
    profile.id === templates[index].id &&
    profile.economicPriority === templates[index].economicPriority &&
    profile.government &&
    profile.objective
  ));
});


test("nation profile names remain unique after the generated name pool is exhausted", () => {
  const templates = Array.from({ length: 210 }, (_, index) => ({
    id: "large-nation-" + index,
    name: "Legacy Nation",
    economicPriority: "commerce"
  }));
  const first = Engine.generateNationProfiles(424242, templates);
  const repeat = Engine.generateNationProfiles(424242, templates);

  assert.equal(first.length, 210);
  assert.deepEqual(first, repeat);
  assert.equal(new Set(first.map(profile => profile.id)).size, 210);
  assert.equal(new Set(first.map(profile => profile.name)).size, 210);
  assert.ok(first.every(profile => profile.name && profile.government && profile.objective));
});
