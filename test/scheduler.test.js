const test = require('node:test');
const assert = require('node:assert/strict');
const base = require('../src/dataset');
const { greedySchedule, backtrackingSchedule, scoreSchedule } = require('../src/scheduler');
const { validateSchedule } = require('../src/validator');

function clone(value) { return structuredClone(value); }
function validResult(dataset, result) {
  assert.equal(result.feasible, true);
  assert.deepEqual(validateSchedule(dataset, result.schedule), []);
}

test('dataset contains 24 sessions, 12 speakers, 4 rooms, 6 slots', () => {
  assert.deepEqual([base.sessions.length, base.speakers.length, base.rooms.length, base.slotIds.length], [24, 12, 4, 6]);
});
test('each speaker is scheduled to two sessions and has availability', () => {
  for (const speaker of base.speakers) {
    assert.equal(base.sessions.filter((session) => session.speaker === speaker.id).length, 2);
    assert.ok(speaker.available.length > 0);
  }
});
test('backtracking finds a valid complete schedule; greedy limitation is reported', () => {
  const greedy = greedySchedule(base);
  const backtracking = backtrackingSchedule(base);
  assert.equal(greedy.feasible, false);
  assert.ok(validateSchedule(base, greedy.schedule).some((error) => error.startsWith('missing session')));
  validResult(base, backtracking);
});
test('strategies produce different outcomes', () => {
  const greedy = greedySchedule(base).schedule;
  const search = backtrackingSchedule(base).schedule;
  assert.notDeepEqual(greedy, search);
});
test('preference score is within its bounds', () => {
  const result = backtrackingSchedule(base);
  assert.ok(scoreSchedule(base, result.schedule) >= 0);
  assert.ok(scoreSchedule(base, result.schedule) <= 240);
});
test('validator detects missing sessions', () => {
  assert.ok(validateSchedule(base, greedySchedule(base).schedule.slice(1)).some((error) => error.startsWith('missing session')));
});
test('validator detects duplicated sessions', () => {
  const schedule = greedySchedule(base).schedule;
  assert.ok(validateSchedule(base, [...schedule, schedule[0]]).some((error) => error.startsWith('duplicate session')));
});
test('validator detects room collisions', () => {
  const schedule = greedySchedule(base).schedule.map((item) => ({ ...item }));
  schedule[1].slot = schedule[0].slot;
  schedule[1].room = schedule[0].room;
  assert.ok(validateSchedule(base, schedule).some((error) => error.startsWith('room collision')));
});
test('validator detects speaker clashes', () => {
  const schedule = greedySchedule(base).schedule.map((item) => ({ ...item }));
  schedule[12].slot = schedule[0].slot;
  assert.ok(validateSchedule(base, schedule).some((error) => error.startsWith('speaker clash')));
});
test('validator detects capacity violations', () => {
  const schedule = greedySchedule(base).schedule.map((item) => ({ ...item }));
  schedule[1].room = 'R4';
  assert.ok(validateSchedule(base, schedule).some((error) => error.startsWith('capacity exceeded')));
});
test('validator detects unavailable speakers', () => {
  const dataset = clone(base);
  dataset.speakers[0].available = ['T2'];
  assert.ok(validateSchedule(dataset, greedySchedule(base).schedule).some((error) => error.startsWith('speaker unavailable')));
});
test('validator detects prerequisite ordering violations', () => {
  const schedule = greedySchedule(base).schedule.map((item) => ({ ...item }));
  schedule.find((item) => item.session === 'S05').slot = 'T1';
  assert.ok(validateSchedule(base, schedule).some((error) => error.startsWith('prerequisite order')));
});
test('validator detects unknown rooms', () => {
  const schedule = greedySchedule(base).schedule.map((item) => ({ ...item }));
  schedule[0].room = 'RX';
  assert.ok(validateSchedule(base, schedule).some((error) => error.startsWith('unknown room')));
});
test('impossible oversized session is rejected', () => {
  const dataset = clone(base);
  dataset.sessions = [{ ...dataset.sessions[0], attendance: 81 }];
  assert.equal(greedySchedule(dataset).feasible, false);
  assert.equal(backtrackingSchedule(dataset).feasible, false);
});
test('impossible empty room set is rejected', () => {
  const dataset = { ...clone(base), rooms: [] };
  assert.equal(greedySchedule(dataset).feasible, false);
  assert.equal(backtrackingSchedule(dataset).feasible, false);
});
test('zero-session boundary returns an empty feasible schedule', () => {
  const dataset = { ...clone(base), sessions: [] };
  assert.equal(greedySchedule(dataset).feasible, true);
  assert.deepEqual(backtrackingSchedule(dataset).schedule, []);
});
test('exact capacity boundary is allowed', () => {
  const dataset = { ...clone(base), sessions: [{ ...base.sessions[0], attendance: 80 }] };
  validResult(dataset, backtrackingSchedule(dataset));
});
test('100 seeded randomized preference cases remain feasible and valid', () => {
  let seed = 20260317;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let index = 0; index < 100; index += 1) {
    const dataset = clone(base);
    for (const session of dataset.sessions) {
      session.preferred = dataset.slotIds[Math.floor(random() * dataset.slotIds.length)];
    }
    const backtracking = backtrackingSchedule(dataset);
    assert.equal(backtracking.feasible, true, `backtracking case ${index + 1}`);
    assert.deepEqual(validateSchedule(dataset, backtracking.schedule), [], `backtracking case ${index + 1}`);
    if (index % 2) {
      const greedy = greedySchedule(dataset);
      if (greedy.feasible) assert.deepEqual(validateSchedule(dataset, greedy.schedule), [], `greedy case ${index + 1}`);
    }
  }
});
