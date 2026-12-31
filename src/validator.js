function validateSchedule(dataset, schedule) {
  const errors = [];
  if (!Array.isArray(schedule)) return ['schedule must be an array'];

  const expected = new Map(dataset.sessions.map((session) => [session.id, session]));
  const assigned = new Map();
  const roomUse = new Set();
  const speakerUse = new Set();

  for (const placement of schedule) {
    if (assigned.has(placement.session)) errors.push(`duplicate session: ${placement.session}`);
    assigned.set(placement.session, placement);
    const session = expected.get(placement.session);
    if (!session) {
      errors.push(`unknown session: ${placement.session}`);
      continue;
    }

    const room = dataset.rooms.find((item) => item.id === placement.room);
    if (!dataset.slotIds.includes(placement.slot)) errors.push(`unknown slot: ${placement.slot}`);
    if (!room) errors.push(`unknown room: ${placement.room}`);
    if (room && session.attendance > room.capacity) errors.push(`capacity exceeded: ${session.id}`);

    const speaker = dataset.speakers.find((item) => item.id === session.speaker);
    if (speaker && !speaker.available.includes(placement.slot)) {
      errors.push(`speaker unavailable: ${session.id}`);
    }

    const roomKey = `${placement.slot}|${placement.room}`;
    if (roomUse.has(roomKey)) errors.push(`room collision: ${roomKey}`);
    roomUse.add(roomKey);

    const speakerKey = `${placement.slot}|${session.speaker}`;
    if (speakerUse.has(speakerKey)) errors.push(`speaker clash: ${speakerKey}`);
    speakerUse.add(speakerKey);
  }

  for (const session of dataset.sessions) {
    if (!assigned.has(session.id)) errors.push(`missing session: ${session.id}`);
    if (!session.prerequisite) continue;
    const current = assigned.get(session.id);
    const prerequisite = assigned.get(session.prerequisite);
    if (!expected.has(session.prerequisite)) errors.push(`unknown prerequisite: ${session.prerequisite}`);
    else if (!current || !prerequisite
      || dataset.slotIds.indexOf(prerequisite.slot) >= dataset.slotIds.indexOf(current.slot)) {
      errors.push(`prerequisite order: ${session.id}`);
    }
  }

  return errors;
}

module.exports = { validateSchedule };
