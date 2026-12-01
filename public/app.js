var runButton = document.getElementById('run');
var statusText = document.getElementById('status');
var headerStatus = document.getElementById('header-status');
var scenarioCount = document.getElementById('scenario-count');
var agentStatus = document.getElementById('agent-status');
var researchHistory = document.getElementById('research-history');
var agentTabs = document.getElementById('agent-tabs');
var agentDetail = document.getElementById('agent-detail');
var evidenceContent = document.getElementById('evidence-content');
var decision = document.getElementById('decision');
var summary = document.getElementById('summary');
var results = document.getElementById('results');

var filePreview = window.location.protocol === 'file:';

function money(value) { return '₹' + Math.round(value).toLocaleString('en-IN'); }
function signedMoney(value) { return (value >= 0 ? '+' : '') + money(value); }
function number(value) { return Math.round(value).toLocaleString('en-IN'); }

function groupedResults(data) {
  var baseline = data.results.filter(function (item) { return item.candidate.parentId === null; })[0];
  var groups = {};
  data.results.forEach(function (item) {
    var name = item.candidate.name || item.candidate.id;
    if (item.candidate.parentId === null) return;
    if (!groups[name]) groups[name] = { best: item, count: 0 };
    groups[name].count += 1;
    if (item.holdout.profit > groups[name].best.holdout.profit) groups[name].best = item;
  });
  return { baseline: baseline, groups: Object.keys(groups).map(function (name) { return { name: name, count: groups[name].count, item: groups[name].best }; }) };
}

function renderAgentDetail(entry) {
  var agent = entry.agent;
  var holdout = entry.holdout || {};
  var status = entry.accepted ? 'Accepted version' : 'Archived version';
  var parent = agent.parentId ? agent.parentId : 'None — starting version';
  agentDetail.innerHTML = '<div class="agent-detail-header"><div><strong>' + agent.name + '</strong><br><small>' + status + ' · Generation ' + agent.generation + '</small></div><span class="' + (entry.accepted ? 'positive' : 'neutral') + '">' + (entry.accepted ? 'Retained' : 'Not promoted') + '</span></div>'
    + '<div class="agent-metrics"><div><small>Validation profit</small><strong>' + money(entry.validation.profit) + '</strong></div><div><small>Holdout profit</small><strong>' + money(holdout.profit || 0) + '</strong></div><div><small>Holdout stockouts</small><strong>' + number(holdout.stockoutUnits || 0) + '</strong></div><div><small>Replenishment spending</small><strong>' + money(holdout.purchaseSpend || 0) + '</strong></div></div>'
    + '<div class="agent-explanation"><strong>Why this version exists</strong><span>' + entry.reason + '</span><span>Search change: ' + (agent.memory && agent.memory.length ? agent.memory[agent.memory.length - 1] : 'Starting configuration') + '</span><span>Parent version: ' + parent + '</span></div>';
}

function renderAgentVersions(data) {
  var recursive = data.recursive;
  if (!recursive || !recursive.archive) {
    agentTabs.innerHTML = '';
    agentDetail.innerHTML = '<div class="notice">Run an experiment to see researcher versions.</div>';
    return;
  }
  agentTabs.innerHTML = recursive.archive.map(function (entry, index) {
    var active = data.agent && data.agent.id === entry.agent.id ? ' active' : (!data.agent && index === 0 ? ' active' : '');
    return '<button type="button" class="agent-tab' + active + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" data-agent-id="' + entry.agent.id + '">Gen ' + entry.agent.generation + ': ' + entry.agent.name + '</button>';
  }).join('');
  var selectedId = data.agent ? data.agent.id : recursive.archive[0].agent.id;
  var selected = recursive.archive.filter(function (entry) { return entry.agent.id === selectedId; })[0] || recursive.archive[0];
  renderAgentDetail(selected);
  Array.prototype.forEach.call(agentTabs.querySelectorAll('.agent-tab'), function (button) {
    button.addEventListener('click', function () {
      Array.prototype.forEach.call(agentTabs.querySelectorAll('.agent-tab'), function (tab) { tab.classList.remove('active'); tab.setAttribute('aria-selected', 'false'); });
      button.classList.add('active');
      button.setAttribute('aria-selected', 'true');
      var entry = recursive.archive.filter(function (item) { return item.agent.id === button.getAttribute('data-agent-id'); })[0];
      renderAgentDetail(entry);
    });
  });
}

function renderEvidence(data) {
  var recursive = data.recursive;
  if (!recursive) {
    evidenceContent.innerHTML = '<div class="notice">Run an experiment to generate evidence.</div>';
    return;
  }
  var baseline = recursive.baseline;
  var holdout = recursive.holdout;
  var change = holdout.profit - baseline.profit;
  evidenceContent.innerHTML = [
    ['Scenarios tested', (data.scenarioNames || data.scenarioSeeds || []).join(', ')],
    ['Agent versions retained', recursive.archive.length],
    ['Holdout profit change', signedMoney(change)],
    ['Promotion gate', recursive.promoted ? 'Passed' : 'Not passed'],
    ['Baseline holdout profit', money(baseline.profit)],
    ['Improved holdout profit', money(holdout.profit)],
    ['Baseline stockouts', number(baseline.stockoutUnits)],
    ['Improved stockouts', number(holdout.stockoutUnits)],
    ['Waste cost', money(holdout.wasteValue || 0)],
    ['Cash shortfalls', number(holdout.cashShortfalls || 0)],
    ['Credit-risk breaches', number(holdout.creditRiskBreaches || 0)]
  ].map(function (item) { return '<div class="evidence-item"><small>' + item[0] + '</small><strong>' + item[1] + '</strong></div>'; }).join('');
}

function render(data) {
  if (scenarioCount) scenarioCount.textContent = 'Scenarios: ' + (data.scenarioNames || data.scenarioSeeds || []).length;
  var best = data.best;
  var grouped = groupedResults(data);
  var baseline = grouped.baseline;
  var recursive = data.recursive;
  var baselineHoldout = baseline ? baseline.holdout.profit : 0;
  var holdoutChange = best.holdout.profit - baselineHoldout;
  var ready = best.holdout.passedSafetyChecks && best.holdout.profit > 0 && holdoutChange > 0;
  agentStatus.className = 'agent-status ' + (recursive && recursive.promoted ? 'agent-improved' : 'agent-not-improved');
  headerStatus.textContent = recursive && recursive.promoted ? '● Researcher promoted' : '● Review required';
  agentStatus.innerHTML = recursive
    ? '<strong>Researcher status: ' + (recursive.promoted ? 'Improved and promoted' : 'No improvement promoted') + '</strong><span>The researcher tested ' + (data.scenarioNames || data.scenarioSeeds || []).length + ' named shop scenarios and retained ' + recursive.archive.length + ' agent versions.</span>'
    : '';
  renderAgentVersions(data);
  renderEvidence(data);
  decision.className = 'decision ' + (ready ? 'decision-ready' : 'decision-warning');
  decision.innerHTML = ready
    ? '<strong>Ready to consider: ' + (best.candidate.name || best.candidate.id) + '</strong><span>' + best.candidate.changeSummary + '. It improved the unseen test period by ' + signedMoney(holdoutChange) + ' versus the current strategy.</span><button type="button" disabled>Approval workflow coming next</button>'
    : '<strong>No strategy is ready for the shop yet</strong><span>The best candidate did not produce positive profit and a better unseen-period result than the current strategy. Use this run for learning, not for placing orders.</span>';
  summary.innerHTML = [
    ['Recommended strategy', ready ? (best.candidate.name || best.candidate.id) : 'None yet'],
    ['Learning-period profit', money(best.validation.profit)],
    ['Unseen-period profit', money(best.holdout.profit)],
    ['Strategy families', grouped.groups.length + 1]
  ].map(function (item) { return '<div class="card"><small>' + item[0] + '</small><strong>' + item[1] + '</strong></div>'; }).join('');
  var rows = [];
  if (baseline) rows.push({ item: baseline, name: 'Current strategy', count: 1, current: true });
  grouped.groups.forEach(function (group) { rows.push({ item: group.item, name: group.name, count: group.count, current: false }); });
  results.innerHTML = '<div class="row"><strong>Strategy</strong><strong>Learning period</strong><strong>Unseen period</strong><strong>Business signals</strong><strong>Decision</strong></div>' + rows.map(function (row) {
    var item = row.item;
    var change = item.holdout.profit - baselineHoldout;
    var itemReady = !row.current && item.holdout.passedSafetyChecks && item.holdout.profit > 0 && change > 0;
    var decisionText = row.current ? 'Current strategy' : (itemReady ? 'Consider' : 'Do not apply');
    var rowClass = row.current ? 'row current-row' : 'row';
    return '<div class="' + rowClass + '"><div><strong>' + row.name + '</strong><br><small>' + item.candidate.changeSummary + (row.current ? '' : '<br>Best of ' + row.count + ' tested versions') + '</small></div><div>' + money(item.validation.profit) + '</div><div>' + money(item.holdout.profit) + (row.current ? '<br><small>Comparison baseline</small>' : '<br><small>' + signedMoney(change) + ' vs current</small>') + '</div><div><small>Stockouts: ' + number(item.holdout.stockoutUnits) + '<br>Replenishment spending: ' + money(item.holdout.cashExposure) + '<br>Excess stock: ' + money(item.holdout.excessInventoryValue) + '</small></div><div class="' + (row.current ? 'neutral' : (itemReady ? 'positive' : 'negative')) + '">' + decisionText + '<br><small>' + (item.holdout.passedSafetyChecks ? 'Rules valid' : 'Needs review') + '</small></div></div>';
  }).join('');
}

function renderFilePreview() {
  statusText.textContent = 'Preview mode — run npm start for live evaluation';
  headerStatus.textContent = '● Preview mode';
  agentStatus.className = 'agent-status agent-not-improved';
  agentStatus.innerHTML = '<strong>Researcher status: Preview only</strong><span>Start the server to run recursive policy research across multiple shop scenarios.</span>';
  decision.className = 'decision decision-warning';
  decision.innerHTML = '<strong>No strategy is ready for the shop yet</strong><span>This static preview demonstrates the retailer-facing result. Start the server to run the real simulator.</span>';
  summary.innerHTML = [
    ['Recommended strategy', 'None yet'],
    ['Learning-period profit', '₹82,400'],
    ['Unseen-period profit', '₹79,850'],
    ['Strategy families', '4']
  ].map(function (item) { return '<div class="card"><small>' + item[0] + '</small><strong>' + item[1] + '</strong></div>'; }).join('');
  results.innerHTML = '<div class="notice">This is a static preview because the file was opened directly. Start the local server with <code>npm start</code> and open <code>http://localhost:3000</code> to run the real simulator.</div>';
}

Array.prototype.forEach.call(document.querySelectorAll('.tab-button'), function (button) {
  button.addEventListener('click', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.tab-button'), function (tab) {
      tab.classList.remove('active');
      tab.setAttribute('aria-selected', 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.view'), function (view) {
      view.classList.remove('active');
      view.hidden = true;
    });
    button.classList.add('active');
    button.setAttribute('aria-selected', 'true');
    var selectedView = document.getElementById(button.getAttribute('data-view'));
    selectedView.classList.add('active');
    selectedView.hidden = false;
  });
});

runButton.addEventListener('click', function () {
  if (filePreview) return renderFilePreview();
  runButton.disabled = true;
  statusText.textContent = 'Evaluating policies…';
  fetch('/api/experiments', { method: 'POST' }).then(function (response) { return response.json(); }).then(function (data) { render(data); statusText.textContent = 'Experiment complete'; runButton.disabled = false; });
});

if (filePreview) renderFilePreview();
