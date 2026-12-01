var simulator = require('./simulator');
var policy = require('./policy');

function evaluate(scenario, candidate, split) {
  var validation = policy.validatePolicy(candidate);
  if (!validation.valid) return { policyId: candidate.id, split: split, passedSafetyChecks: false, reason: validation.reason, score: -Infinity };
  var splitStart = split === 'holdout' ? Math.floor(scenario.days * 0.67) : 0;
  var splitEnd = split === 'discovery' ? Math.floor(scenario.days * 0.67) : scenario.days;
  var metrics = simulator.simulate(scenario, candidate, splitStart, splitEnd);
  var score = metrics.profit - metrics.stockoutUnits * 100 - metrics.excessInventoryValue * 0.1 - metrics.wasteValue * 0.5 - metrics.creditRiskBreaches * 500 - metrics.cashShortfalls * 100;
  return Object.assign({ policyId: candidate.id, split: split, score: score, passedSafetyChecks: validation.valid && metrics.creditRiskBreaches === 0 }, metrics);
}

module.exports = { evaluate: evaluate };
