var http = require('http');
var fs = require('fs');
var path = require('path');
var scenarios = require('./lib/scenarios');
var search = require('./lib/search');
var agent = require('./lib/agent');
var experimentStore = require('./lib/experiment-store');

var publicDir = path.join(__dirname, 'public');
var lastRun = null;

function createExperiment() {
  var scenarioSet = scenarios.catalog();
  var recursive = agent.runRecursiveImprovement(scenarioSet, { generations: 2 });
  var finalSearch = search.runSearch(scenarioSet[0], recursive.bestAgent.searchSteps, recursive.bestAgent);
  var run = {
    id: 'run-' + Date.now(),
    createdAt: new Date().toISOString(),
    scenarioSeeds: scenarioSet.map(function (scenario) { return scenario.seed; }),
    scenarioNames: scenarioSet.map(function (scenario) { return scenario.name; }),
    scenarios: scenarioSet.map(function (scenario) { return { id: scenario.id, name: scenario.name, seed: scenario.seed }; }),
    agent: recursive.bestAgent,
    recursive: {
      promoted: recursive.promoted,
      baseline: recursive.baseline.totals,
      validation: recursive.validation.totals,
      holdout: recursive.holdout.totals,
      archive: recursive.archive
    },
    baseline: finalSearch.baseline,
    results: finalSearch.results,
    best: finalSearch.best
  };
  experimentStore.saveRun(run);
  return run;
}

function send(response, status, body, type) {
  response.writeHead(status, { 'Content-Type': type || 'application/json; charset=utf-8' });
  response.end(type ? body : JSON.stringify(body));
}

function handle(request, response) {
  if (request.url === '/api/experiments' && request.method === 'POST') {
    lastRun = createExperiment();
    return send(response, 200, lastRun);
  }
  if (request.url === '/api/experiments/latest' && (lastRun || experimentStore.latest())) return send(response, 200, lastRun || experimentStore.latest());
  if (request.url === '/api/experiments/latest' && !lastRun) return send(response, 404, { error: 'No experiment has been run yet' });
  var file = request.url === '/' ? '/index.html' : request.url;
  var safeFile = path.normalize(file).replace(/^([.][.][\\/])+/, '');
  var filePath = path.join(publicDir, safeFile);
  if (!filePath.startsWith(publicDir)) return send(response, 403, { error: 'Forbidden' });
  fs.readFile(filePath, function (error, content) {
    if (error) return send(response, 404, { error: 'Not found' });
    var type = filePath.endsWith('.html') ? 'text/html; charset=utf-8' : filePath.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8';
    send(response, 200, content, type);
  });
}

var port = Number(process.env.PORT) || 3000;
http.createServer(handle).listen(port, function () { console.log('StockPilot running at http://localhost:' + port); });
