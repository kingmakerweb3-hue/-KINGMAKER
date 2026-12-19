const test = require("node:test");
const assert = require("node:assert/strict");
const Engine = require("../src/engine.js");

const SEEDS = [1, 7, 73, 925001, 925002, 0x7fffffff, 0x80000000, 0xffffffff];

test("expanded archipelagos preserve deterministic nation, settlement and resource invariants across seeds", () => {
  let firstSeedLayout = null;

  for (const seed of SEEDS) {
    const state = Engine.createInitialState({ seed, worldSize: "expanded" });
    const repeat = Engine.createInitialState({ seed, worldSize: "expanded" });
    const territories = state.world.territories;
    const territoryById = new Map(territories.map(territory => [territory.id, territory]));

    assert.equal(state.world.mapSize, "expanded", `seed ${seed}: map size`);
    assert.equal(territories.length, 15, `seed ${seed}: territory count`);
    assert.equal(new Set(territories.map(item => item.id)).size, territories.length, `seed ${seed}: unique territory IDs`);
    assert.deepEqual(territories, repeat.world.territories, `seed ${seed}: deterministic territories`);
    assert.deepEqual(state.world.resourceNodes, repeat.world.resourceNodes, `seed ${seed}: deterministic deposits`);
    assert.deepEqual(state.world.rivalFacilities, repeat.world.rivalFacilities, `seed ${seed}: deterministic facilities`);

    for (const rivalId of Object.keys(state.rivals)) {
      const owned = territories.filter(territory => territory.owner === rivalId);
      assert.equal(owned.length, 2, `seed ${seed}: ${rivalId} starting regions`);
      for (const territory of owned) {
        const facilities = state.world.rivalFacilities.filter(item => item.territoryId === territory.id);
        const deposits = state.world.resourceNodes.filter(item => item.territoryId === territory.id);
        assert.equal(facilities.length, 2, `seed ${seed}: ${territory.id} facilities`);
        assert.ok(deposits.length >= 1, `seed ${seed}: ${territory.id} resource placement`);

        for (const deposit of deposits) {
          assert.ok(Math.hypot(deposit.x - territory.x, deposit.z - territory.z) <= territory.radius + 0.2,
            `seed ${seed}: ${deposit.id} lies inside its region`);
        }
        for (const facility of facilities) {
          assert.equal(facility.ownerId, rivalId, `seed ${seed}: ${facility.id} owner`);
          assert.ok(Math.hypot(facility.x - territory.x, facility.z - territory.z) <= territory.radius * 0.82,
            `seed ${seed}: ${facility.id} lies inside its region`);
          for (const deposit of deposits) {
            assert.ok(Math.hypot(facility.x - deposit.x, facility.z - deposit.z) >= 1.45,
              `seed ${seed}: ${facility.id} does not overlap ${deposit.id}`);
          }
        }
        assert.ok(Math.hypot(facilities[0].x - facilities[1].x, facilities[0].z - facilities[1].z) >= 1.45,
          `seed ${seed}: rival facilities do not overlap`);
      }
    }

    assert.ok(state.world.remoteCitizens.length <= 64, `seed ${seed}: representative resident limit`);
    assert.ok(state.world.resourceNodes.every(node => territoryById.has(node.territoryId)),
      `seed ${seed}: every deposit belongs to a generated region`);

    const restored = Engine.migrateSave(JSON.parse(Engine.exportSave(state)));
    assert.deepEqual(restored.world.territories, territories, `seed ${seed}: saved regions`);
    assert.deepEqual(restored.world.resourceNodes, state.world.resourceNodes, `seed ${seed}: saved resources`);
    assert.deepEqual(restored.world.rivalFacilities, state.world.rivalFacilities, `seed ${seed}: saved nation infrastructure`);

    if (firstSeedLayout === null) firstSeedLayout = territories;
    else if (seed !== SEEDS[0]) {
      assert.notDeepEqual(territories, firstSeedLayout, `seed ${seed}: distinct world layout`);
    }
  }
});

test("standard and expanded campaign sizes retain their separate territory contracts", () => {
  const standard = Engine.createInitialState({ seed: 20261218, worldSize: "standard" });
  const expanded = Engine.createInitialState({ seed: 20261218, worldSize: "expanded" });

  assert.equal(standard.world.mapSize, "standard");
  assert.equal(standard.world.territories.length, 9);
  assert.equal(expanded.world.mapSize, "expanded");
  assert.equal(expanded.world.territories.length, 15);
  assert.deepEqual(standard.world.territories[0], expanded.world.territories[0]);
  assert.doesNotThrow(() => Engine.validateSave(JSON.parse(Engine.exportSave(standard))));
  assert.doesNotThrow(() => Engine.validateSave(JSON.parse(Engine.exportSave(expanded))));
});
