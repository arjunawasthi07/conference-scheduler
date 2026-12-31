function clonePlacement(placement) {
  return { session: placement.session, slot: placement.slot, room: placement.room };
}

function scoreSchedule(dataset, schedule) {
  const byId = new Map(dataset.sessions.map((session) => [session.id, session]));
  return schedule.reduce((total, placement) => {
    return total + (byId.get(placement.session)?.preferred === placement.slot ? 10 : 0);
  }, 0);
}

function firstValidPlacement(dataset, session, schedule, slotOrder, roomOrder) {
  const byId = new Map(dataset.sessions.map((item) => [item.id, item]));
  const prerequisite = session.prerequisite
    ? schedule.find((placement) => placement.session === session.prerequisite)
    : null;
  if (session.prerequisite && !prerequisite) return null;

  for (const slot of slotOrder) {
    if (prerequisite && dataset.slotIds.indexOf(prerequisite.slot) >= dataset.slotIds.indexOf(slot)) continue;
    if (!dataset.speakers.find((speaker) => speaker.id === session.speaker)?.available.includes(slot)) continue;
    if (schedule.some((placement) => placement.slot === slot
      && byId.get(placement.session)?.speaker === session.speaker)) continue;

    for (const room of roomOrder) {
      if (room.capacity < session.attendance) continue;
      if (schedule.some((placement) => placement.slot === slot && placement.room === room.id)) continue;
      return { session: session.id, slot, room: room.id };
    }
  }
  return null;
}

function greedySchedule(dataset) {
  const schedule = [];
  let checks = 0;

  for (const session of dataset.sessions) {
    const slotOrder = [...dataset.slotIds].sort((a, b) => {
      return (b === session.preferred) - (a === session.preferred)
        || dataset.slotIds.indexOf(a) - dataset.slotIds.indexOf(b);
    });
    const placement = firstValidPlacement(dataset, session, schedule, slotOrder, dataset.rooms);
    checks += dataset.slotIds.length * dataset.rooms.length;
    if (!placement) return { feasible: false, schedule, effort: checks };
    schedule.push(placement);
  }

  return { feasible: true, schedule, effort: checks };
}

function backtrackingSchedule(dataset) {
  const assigned = new Map();
  let checks = 0;
  let nodes = 0;

  function candidatePlacements(session) {
    const priorSchedule = [...assigned.values()];
    const byId = new Map(dataset.sessions.map((item) => [item.id, item]));
    const prerequisite = session.prerequisite ? assigned.get(session.prerequisite) : null;
    if (session.prerequisite && !prerequisite) return [];
    const slotOrder = [...dataset.slotIds].sort((a, b) => {
      return (b === session.preferred) - (a === session.preferred)
        || dataset.slotIds.indexOf(a) - dataset.slotIds.indexOf(b);
    });
    const result = [];

    for (const slot of slotOrder) {
      if (prerequisite && dataset.slotIds.indexOf(prerequisite.slot) >= dataset.slotIds.indexOf(slot)) continue;
      if (!dataset.speakers.find((speaker) => speaker.id === session.speaker)?.available.includes(slot)) continue;
      if (priorSchedule.some((placement) => placement.slot === slot
        && byId.get(placement.session)?.speaker === session.speaker)) continue;
      for (const room of dataset.rooms) {
        checks += 1;
        if (room.capacity < session.attendance) continue;
        if (priorSchedule.some((placement) => placement.slot === slot && placement.room === room.id)) continue;
        result.push({ session: session.id, slot, room: room.id });
      }
    }
    return result;
  }

  function search() {
    nodes += 1;
    if (assigned.size === dataset.sessions.length) return true;

    const ready = dataset.sessions.filter((session) => !assigned.has(session.id)
      && (!session.prerequisite || assigned.has(session.prerequisite)));
    const ranked = ready.map((session) => ({ session, placements: candidatePlacements(session) }))
      .sort((a, b) => a.placements.length - b.placements.length
        || a.session.id.localeCompare(b.session.id));
    if (!ranked.length || ranked[0].placements.length === 0) return false;

    const { session } = ranked[0];
    for (const placement of ranked[0].placements) {
      assigned.set(session.id, placement);
      if (search()) return true;
      assigned.delete(session.id);
    }
    return false;
  }

  const feasible = search();
  return {
    feasible,
    schedule: feasible ? dataset.sessions.map((session) => clonePlacement(assigned.get(session.id))) : [],
    effort: { nodes, checks },
  };
}

module.exports = { greedySchedule, backtrackingSchedule, scoreSchedule };
