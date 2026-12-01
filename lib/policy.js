var LIMITS = { maxLookbackDays: 60, maxOrderUnits: 200, maxOrderValue: 20000 };

function validatePolicy(policy) {
  var rules = policy && policy.rules;
  if (!rules || !Number.isInteger(rules.lookbackDays) || rules.lookbackDays < 1 || rules.lookbackDays > LIMITS.maxLookbackDays) {
    return { valid: false, reason: 'lookbackDays must be an integer from 1 to 60' };
  }
  if (typeof rules.reorderMultiplier !== 'number' || rules.reorderMultiplier < 0.5 || rules.reorderMultiplier > 3) {
    return { valid: false, reason: 'reorderMultiplier must be between 0.5 and 3' };
  }
  if (typeof rules.weekendMultiplier !== 'number' || rules.weekendMultiplier < 0.5 || rules.weekendMultiplier > 2) {
    return { valid: false, reason: 'weekendMultiplier must be between 0.5 and 2' };
  }
  if (typeof rules.maxOrderValue !== 'number' || rules.maxOrderValue < 0 || rules.maxOrderValue > LIMITS.maxOrderValue) {
    return { valid: false, reason: 'maxOrderValue is outside the safe range' };
  }
  return { valid: true };
}

function baseline() {
  return { id: 'baseline-standard-7-day', name: 'Standard 7-day Reorder', parentId: null, kind: 'reorder', rules: { lookbackDays: 7, reorderMultiplier: 1, weekendMultiplier: 1, maxOrderValue: 10000 }, changeSummary: 'Orders based on average sales from the last 7 days' };
}

function candidates(parent, config) {
  config = config || {};
  var rules = parent.rules;
  var lookbackStep = config.lookbackStep || 7;
  var reorderStep = config.reorderStep || 0.15;
  var weekendStep = config.weekendStep || 0.15;
  var cashStep = config.cashStep || 1000;
  return [
    { slug: 'longer-demand-window', name: 'Longer Demand Window', rules: { lookbackDays: Math.min(60, rules.lookbackDays + lookbackStep), reorderMultiplier: Math.min(3, rules.reorderMultiplier + reorderStep), weekendMultiplier: rules.weekendMultiplier, maxOrderValue: rules.maxOrderValue }, summary: 'Looks further back and orders a little more for steady demand' },
    { slug: 'weekend-demand-buffer', name: 'Weekend Demand Buffer', rules: { lookbackDays: rules.lookbackDays, reorderMultiplier: rules.reorderMultiplier, weekendMultiplier: Math.min(2, rules.weekendMultiplier + weekendStep), maxOrderValue: rules.maxOrderValue }, summary: 'Keeps extra stock for stronger weekend sales' },
    { slug: 'lower-order-cap', name: 'Lower-Order-Cap Reorder', rules: { lookbackDays: Math.max(1, rules.lookbackDays - 3), reorderMultiplier: rules.reorderMultiplier, weekendMultiplier: rules.weekendMultiplier, maxOrderValue: Math.max(1000, rules.maxOrderValue - cashStep) }, summary: 'Limits each order to protect cash, accepting some stockout risk' }
  ].map(function (candidate) {
    return { id: parent.id + '--' + candidate.slug, name: candidate.name, parentId: parent.id, kind: 'reorder', rules: candidate.rules, changeSummary: candidate.summary };
  });
}

module.exports = { baseline: baseline, candidates: candidates, validatePolicy: validatePolicy };
