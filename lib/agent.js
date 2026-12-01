var policy = require('./policy');
var search = require('./search');

var BASE_AGENT = {
  id: 'agent-baseline',
  name: 'Baseline policy researcher',
  generation: 0,
  searchSteps: 8,
  branchWidth: 3,
  lookbackStep: 7,
  reorderStep: 0.15,
  weekendStep: 0.15,
  cashStep: 1000,
  memory: []
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function proposeVariants(parent) {
  var variants = [
    { slug: 'broader-search', name: 'Broader policy search', searchSteps: parent.searchSteps + 2, branchWidth: 3, lookbackStep: parent.lookbackStep, reorderStep: parent.reorderStep, weekendStep: parent.weekendStep, cashStep: parent.cashStep },
    { slug: 'cash-aware-search', name: 'Cash-aware policy search', searchSteps: parent.searchSteps, branchWidth: 3, lookbackStep: parent.lookbackStep, reorderStep: parent.reorderStep, weekendStep: parent.weekendStep, cashStep: Math.max(500, parent.cashStep / 2) },
    { slug: 'weekend-aware-search', name: 'Weekend-aware policy search', searchSteps: parent.searchSteps, branchWidth: 3, lookbackStep: parent.lookbackStep, reorderStep: parent.reorderStep, weekendStep: Math.min(0.3, parent.weekendStep + 0.05), cashStep: parent.cashStep }
  ];
  return variants.map(function (variant) {
    var next = clone(parent);
    next.id = parent.id + '--' + variant.slug;
    next.parentId = parent.id;
    next.name = variant.name;
    next.generation = parent.generation + 1;
    next.searchSteps = variant.searchSteps;
    next.branchWidth = variant.branchWidth;
    next.lookbackStep = variant.lookbackStep;
    next.reorderStep = variant.reorderStep;
    next.weekendStep = variant.weekendStep;
    next.cashStep = variant.cashStep;
    next.memory = (parent.memory || []).concat(['Tried ' + variant.name]);
    return next;
  });
}

function evaluateAgent(agent, scenarios, split) {
  var totals = { profit: 0, stockoutUnits: 0, purchaseSpend: 0, wasteValue: 0, cashShortfalls: 0, creditRiskBreaches: 0, score: 0 };
  var experiments = [];
  scenarios.forEach(function (scenario) {
    var result = search.runSearch(scenario, agent.searchSteps, agent, { evaluateHoldout: false });
    var selected = result.best;
    var evaluation = split === 'holdout' ? search.evaluateCandidate(scenario, selected.candidate, agent, 'holdout') : selected.validation;
    totals.profit += evaluation.profit;
    totals.stockoutUnits += evaluation.stockoutUnits;
    totals.purchaseSpend += evaluation.purchaseSpend;
    totals.wasteValue += evaluation.wasteValue || 0;
    totals.cashShortfalls += evaluation.cashShortfalls || 0;
    totals.creditRiskBreaches += evaluation.creditRiskBreaches || 0;
    totals.score += evaluation.score;
    experiments.push({ scenarioSeed: scenario.seed, result: result, evaluation: evaluation });
  });
  return { totals: totals, experiments: experiments };
}

function runRecursiveImprovement(scenarios, options) {
  options = options || {};
  var generations = options.generations || 2;
  var archive = [];
  var current = clone(BASE_AGENT);
  var baselineValidation = evaluateAgent(current, scenarios, 'discovery');
  var baselineEvaluation = evaluateAgent(current, scenarios, 'holdout');
  archive.push({ agent: clone(current), validation: baselineValidation.totals, holdout: baselineEvaluation.totals, accepted: true, reason: 'Starting agent' });
  for (var generation = 0; generation < generations; generation += 1) {
    var variants = proposeVariants(current);
    var scored = variants.map(function (variant) {
      var validation = evaluateAgent(variant, scenarios, 'discovery');
      return { agent: variant, validation: validation.totals };
    });
    scored.sort(function (a, b) { return b.validation.score - a.validation.score; });
    var winner = scored[0];
    scored.forEach(function (entry) {
      archive.push({ agent: clone(entry.agent), validation: entry.validation, accepted: entry.agent.id === winner.agent.id, reason: entry.agent.id === winner.agent.id ? 'Best validation score in generation ' + (generation + 1) : 'Did not beat the generation winner' });
    });
    current = winner.agent;
  }
  var finalValidation = evaluateAgent(current, scenarios, 'discovery');
  var finalHoldout = evaluateAgent(current, scenarios, 'holdout');
  archive.forEach(function (entry) {
    entry.holdout = evaluateAgent(entry.agent, scenarios, 'holdout').totals;
  });
  var baselineProfit = baselineEvaluation.totals.profit;
  var promoted = finalHoldout.totals.profit > baselineProfit && finalHoldout.totals.profit > 0;
  return { bestAgent: current, baseline: baselineEvaluation, validation: finalValidation, holdout: finalHoldout, promoted: promoted, archive: archive };
}

module.exports = { BASE_AGENT: BASE_AGENT, proposeVariants: proposeVariants, runRecursiveImprovement: runRecursiveImprovement };
