const memory = new Map();
const unavailable = new Set();

export function getOpened(calendarId) {
  if (unavailable.has(calendarId)) return { ...memory.get(calendarId) };
  try {
    const raw = localStorage.getItem(`advent2026:v1:${calendarId}`);
    const data = raw ? JSON.parse(raw) : {};
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid saved calendar progress");
    }
    memory.set(calendarId, data);
    return { ...data };
  } catch (error) {
    console.warn("Calendar progress is unavailable; using temporary storage.", error);
    unavailable.add(calendarId);
    return { ...memory.get(calendarId) };
  }
}

export function markOpened(calendarId, day) {
  const opened = getOpened(calendarId);
  opened[day] = new Date().toISOString();
  memory.set(calendarId, opened);
  if (!unavailable.has(calendarId)) {
    try {
      localStorage.setItem(`advent2026:v1:${calendarId}`, JSON.stringify(opened));
    } catch (error) {
      console.warn("Calendar progress could not be saved; using temporary storage.", error);
      unavailable.add(calendarId);
    }
  }
}
