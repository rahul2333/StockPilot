var policy = require('./policy');
var evaluator = require('./evaluator');

function evaluateCandidate(scenario, candidate, agent, split) {
  return evaluator.evaluate(scenario, candidate, split);
}

function runSearch(scenario, budget, agent, options) {
  agent = agent || {};
  options = options || {};
  var baseline = policy.baseline();
  var archive = [baseline];
  var results = [];
  var frontier = [baseline];
  var steps = budget || agent.searchSteps || 6;
  for (var step = 0; step < steps; step += 1) {
    var parent = frontier[step % frontier.length];
    var next = step === 0 ? [parent] : policy.candidates(parent, agent).slice(0, agent.branchWidth || 3);
    next.forEach(function (candidate) {
      if (archive.some(function (item) { return item.id === candidate.id; })) return;
      archive.push(candidate);
      var validation = evaluator.evaluate(scenario, candidate, 'discovery');
      var holdout = options.evaluateHoldout === false ? null : evaluateCandidate(scenario, candidate, agent, 'holdout');
      results.push({ candidate: candidate, validation: validation, holdout: holdout });
      frontier.push(candidate);
    });
  }
  var baselineValidation = evaluator.evaluate(scenario, baseline, 'discovery');
  results.unshift({ candidate: baseline, validation: baselineValidation, holdout: options.evaluateHoldout === false ? null : evaluateCandidate(scenario, baseline, agent, 'holdout') });
  results.sort(function (a, b) { return b.validation.score - a.validation.score; });
  return { baseline: baseline, archive: archive, results: results, best: results[0] };
}

module.exports = { runSearch: runSearch, evaluateCandidate: evaluateCandidate };
