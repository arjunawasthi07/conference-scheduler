const slotIds = Array.from({ length: 6 }, (_, index) => `T${index + 1}`);

const rooms = [80, 60, 40, 25].map((capacity, index) => ({
  id: `R${index + 1}`,
  capacity,
}));

const speakers = Array.from({ length: 12 }, (_, index) => ({
  id: `P${String(index + 1).padStart(2, '0')}`,
  available: [...slotIds],
}));

const sessions = Array.from({ length: 24 }, (_, index) => {
  const targetSlotIndex = Math.floor(index / 4);
  const isPrerequisiteChain = index % 4 === 0;
  const preferredSlotIndex = isPrerequisiteChain
    ? targetSlotIndex
    : (index % 3 === 0 ? (targetSlotIndex + 1) % slotIds.length : targetSlotIndex);

  return {
    id: `S${String(index + 1).padStart(2, '0')}`,
    speaker: `P${String((index % 12) + 1).padStart(2, '0')}`,
    attendance: [38, 72, 22, 54][index % 4],
    preferred: slotIds[preferredSlotIndex],
    prerequisite: index >= 4 && isPrerequisiteChain
      ? `S${String(index - 3).padStart(2, '0')}`
      : null,
  };
});

module.exports = { slotIds, rooms, speakers, sessions };
