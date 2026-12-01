var fs = require('fs');
var path = require('path');

var filePath = path.join(__dirname, '..', 'data', 'experiments.json');

function readRuns() {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    return [];
  }
}

function saveRun(run) {
  var runs = readRuns();
  runs.push(run);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(runs.slice(-20), null, 2));
  return run;
}

function latest() {
  var runs = readRuns();
  return runs.length ? runs[runs.length - 1] : null;
}

module.exports = { saveRun: saveRun, latest: latest };
