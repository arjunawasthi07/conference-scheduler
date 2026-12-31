const dataset = require('./dataset');
const { greedySchedule, backtrackingSchedule, scoreSchedule } = require('./scheduler');
const { validateSchedule } = require('./validator');

const results = [
  { name: 'Preference-first sequential greedy', ...greedySchedule(dataset) },
  { name: 'Minimum-remaining-values backtracking', ...backtrackingSchedule(dataset) },
].map((result) => ({
  ...result,
  preferenceScore: result.feasible ? scoreSchedule(dataset, result.schedule) : null,
  validationErrors: validateSchedule(dataset, result.schedule),
}));

console.log(JSON.stringify({
  dataset: { sessions: dataset.sessions.length, speakers: dataset.speakers.length,
    rooms: dataset.rooms, slots: dataset.slotIds, speakerAvailability: dataset.speakers,
    sessionDetails: dataset.sessions },
  results,
}, null, 2));
