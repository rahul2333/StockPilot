var scenarios = require('./scenarios');
var search = require('./search');
var agent = require('./agent');

var scenarioSet = scenarios.catalog();
var recursive = agent.runRecursiveImprovement(scenarioSet, { generations: 2 });
var result = search.runSearch(scenarioSet[0], recursive.bestAgent.searchSteps, recursive.bestAgent);
console.log(JSON.stringify({
  bestPolicy: result.best.candidate.name,
  bestPolicyId: result.best.candidate.id,
  scenarioNames: scenarioSet.map(function (scenario) { return scenario.name; }),
  agentVersion: recursive.bestAgent.name,
  recursiveImprovementPromoted: recursive.promoted,
  agentHoldoutTotals: recursive.holdout.totals,
  validation: result.best.validation,
  holdout: result.best.holdout,
  candidatesEvaluated: result.results.length
}, null, 2));
