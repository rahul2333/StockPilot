var test = require('node:test');
var assert = require('node:assert/strict');
var scenarios = require('../lib/scenarios');
var policy = require('../lib/policy');
var evaluator = require('../lib/evaluator');
var search = require('../lib/search');
var agent = require('../lib/agent');

test('scenario generation is deterministic', function () {
  assert.deepEqual(scenarios.createScenario(42), scenarios.createScenario(42));
});

test('unsafe policies are rejected', function () {
  var invalid = policy.baseline();
  invalid.rules.lookbackDays = 999;
  assert.equal(policy.validatePolicy(invalid).valid, false);
});

test('evaluation produces metrics and holdout results', function () {
  var scenario = scenarios.createScenario(42);
  var result = evaluator.evaluate(scenario, policy.baseline(), 'holdout');
  assert.equal(result.split, 'holdout');
  assert.equal(typeof result.profit, 'number');
  assert.equal(typeof result.purchaseSpend, 'number');
  assert.equal(typeof result.costOfGoodsSold, 'number');
});

test('search retains an archive and best candidate', function () {
  var result = search.runSearch(scenarios.createScenario(42), 5);
  assert.ok(result.archive.length > 1);
  assert.ok(result.best.candidate);
});

test('recursive researcher is promoted only when holdout profit improves', function () {
  var scenarioSet = [scenarios.createScenario(42), scenarios.createScenario(7), scenarios.createScenario(99)];
  var result = agent.runRecursiveImprovement(scenarioSet, { generations: 2 });
  assert.ok(result.archive.length >= 7);
  assert.equal(result.promoted, true);
  assert.ok(result.holdout.totals.profit > result.baseline.totals.profit);
  assert.ok(result.holdout.totals.profit > 0);
  assert.ok(result.archive.some(function (entry) { return entry.agent.generation === 1 && entry.accepted; }));
  assert.ok(result.archive.some(function (entry) { return entry.agent.generation === 2 && entry.accepted; }));
  assert.ok(result.archive.some(function (entry) { return entry.agent.parentId; }));
});
