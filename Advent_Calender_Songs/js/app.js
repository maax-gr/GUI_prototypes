import { canOpenDate, isPreviewMode } from "./date.js";
import { getOpened, markOpened } from "./storage.js";
import { createDoor, setDoorOpened } from "./door.js";
import { renderDayPage } from "./dayPage.js";

const calendar = document.querySelector("#calendar");
const dayPage = document.querySelector("#day-page");
const errorBox = document.querySelector("#error");
const toast = document.querySelector("#toast");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let calendarId;
let days;
let state = "idle";
let savedScroll = 0;
let transitionId = 0;
let clone;
let toastTimer;
let activeDay;
let previewMode;
let dateTimer;

history.scrollRestoration = "manual";

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
}

function futureMessage(day) {
  return `Dieses Türchen öffnet sich erst am ${day.day}. Dezember.`;
}

function storageId() {
  return previewMode ? `${calendarId}:preview` : calendarId;
}

function refreshDoorStates() {
  const opened = getOpened(storageId());
  calendar.querySelectorAll(".door").forEach((button) => {
    setDoorOpened(button, Boolean(opened[button.dataset.day]));
  });
}

function syncPreviewMode() {
  const current = isPreviewMode();
  if (current === previewMode) return false;
  previewMode = current;
  if (state !== "idle" || location.hash) {
    history.replaceState(null, "", location.pathname + location.search);
    showCalendar();
  } else {
    refreshDoorStates();
  }
  return true;
}

function scheduleDateRefresh() {
  clearTimeout(dateTimer);
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  dateTimer = setTimeout(() => {
    syncPreviewMode();
    scheduleDateRefresh();
  }, midnight - now + 50);
}

async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

function validateCalendar(data) {
  if (!data || data.year !== 2026 || typeof data.title !== "string" || !data.title.trim() ||
      !Array.isArray(data.days) || data.days.length !== 24) throw new Error("Invalid calendar");
  const seen = new Set();
  for (const day of data.days) {
    if (!day || !Number.isInteger(day.day) || day.day < 1 || day.day > 24 ||
        seen.has(day.day) || day.date !== `2026-12-${String(day.day).padStart(2, "0")}` ||
        (day.message !== undefined && typeof day.message !== "string") ||
        !Array.isArray(day.songs) || day.songs.length < 1 || day.songs.length > 3) {
      throw new Error("Invalid calendar day");
    }
    seen.add(day.day);
    for (const song of day.songs) {
      if (!song || typeof song.spotifyUrl !== "string" ||
          !/^https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]+$/.test(song.spotifyUrl) ||
          (song.type !== undefined && song.type !== "spotify-embed")) {
        throw new Error("Invalid song");
      }
      if (song.type !== "spotify-embed" &&
          (!["title", "artist", "album", "cover"].every(
            (key) => typeof song[key] === "string" && song[key].trim()
          ) || /^(?:\/|[a-z]+:)/i.test(song.cover) || song.cover.split("/").includes(".."))) {
        throw new Error("Invalid song information");
      }
    }
  }
}

function validateLayout(layout) {
  if (!layout || !Array.isArray(layout.rows) || !Array.isArray(layout.doors) ||
      layout.rows.some((count) => !Number.isInteger(count) || count < 1 || count > 3) ||
      layout.rows.reduce((sum, count) => sum + count, 0) !== 24 || layout.doors.length !== 24) {
    throw new Error("Invalid layout");
  }
  const seen = new Set();
  const slots = new Set();
  for (const door of layout.doors) {
    if (!door || !Number.isInteger(door.day) || door.day < 1 || door.day > 24 || seen.has(door.day) ||
        !Number.isInteger(door.row) || door.row < 0 || door.row >= layout.rows.length ||
        !Number.isInteger(door.col) || door.col < 0 || door.col >= layout.rows[door.row] ||
        slots.has(`${door.row}:${door.col}`) ||
        ![door.x, door.dy, door.rot].every(Number.isFinite) ||
        door.x < 14 || door.x > 86 || !["ochre", "teal", "rose", "plum"].includes(door.variant)) {
      throw new Error("Invalid door layout");
    }
    seen.add(door.day);
    slots.add(`${door.row}:${door.col}`);
  }
}

function makeCalendar(data, layout) {
  const header = document.createElement("header");
  header.className = "calendar-header";
  if (data.title.includes("\n")) header.classList.add("multiline");
  const title = document.createElement("h1");
  title.textContent = data.title;
  const ornament = document.createElement("img");
  ornament.src = "assets/ornament-star.svg";
  ornament.alt = "";
  ornament.className = "header-star";
  header.append(title, ornament);
  const grid = document.createElement("div");
  grid.className = "door-grid";
  const opened = getOpened(storageId());
  layout.rows.forEach((_, rowIndex) => {
    const row = document.createElement("div");
    row.className = "door-row";
    layout.doors.filter((door) => door.row === rowIndex).forEach((entry) => {
      const day = days.get(entry.day);
      row.append(createDoor(day, entry, Boolean(opened[entry.day]), openDoor));
    });
    grid.append(row);
  });
  calendar.replaceChildren(header, grid);
}

function cancelTransition() {
  transitionId++;
  calendar.getAnimations().forEach((animation) => animation.cancel());
  dayPage.getAnimations().forEach((animation) => animation.cancel());
  dayPage.classList.remove("zooming");
  if (clone) {
    clone.getAnimations().forEach((animation) => animation.cancel());
    clone.remove();
    clone = null;
  }
}

function backToCalendar() {
  if (history.state && history.state.adventDay) {
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    showCalendar();
  }
}

function showCalendar() {
  cancelTransition();
  refreshDoorStates();
  dayPage.hidden = true;
  dayPage.replaceChildren();
  calendar.hidden = false;
  state = "idle";
  window.scrollTo(0, savedScroll);
}

function showDay(day, reuseRendered = false) {
  if (!reuseRendered) renderDayPage(dayPage, day, backToCalendar);
  dayPage.hidden = false;
  calendar.hidden = true;
  state = "dayPage";
  dayPage.querySelector(".back").focus({ preventScroll: true });
}

function finishOpening(day) {
  const reuseRendered = state === "zooming";
  cancelTransition();
  setDoorOpened(calendar.querySelector(`[data-day="${day.day}"]`), true);
  history.pushState({ adventDay: day.day }, "", `#day-${day.day}`);
  showDay(day, reuseRendered);
}

function preloadSongs(day) {
  return Promise.all(day.songs.filter((song) => song.type !== "spotify-embed").map((song) => new Promise((resolve) => {
    const image = new Image();
    image.onload = resolve;
    image.onerror = () => {
      console.warn(`Could not load cover: ${song.cover}`);
      resolve();
    };
    image.src = song.cover;
  })));
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openDoor(day, button) {
  syncPreviewMode();
  if (state !== "idle") return;
  if (!canOpenDate(day.date)) {
    button.classList.remove("shake");
    void button.offsetWidth;
    button.classList.add("shake");
    showToast(futureMessage(day));
    return;
  }

  savedScroll = window.scrollY;
  const wasOpened = Boolean(getOpened(storageId())[day.day]);
  markOpened(storageId(), day.day);
  state = "opening";
  activeDay = day;
  const id = ++transitionId;
  await preloadSongs(day);
  if (id !== transitionId) return;
  if (!wasOpened) {
    setDoorOpened(button, true);
    if (!reducedMotion.matches) await pause(1250);
  }
  if (id !== transitionId) return;

  state = "zooming";
  renderDayPage(dayPage, day, backToCalendar);
  dayPage.hidden = false;
  if (reducedMotion.matches || day.songs[0].type === "spotify-embed") {
    const duration = reducedMotion.matches ? 200 : 700;
    await Promise.all([
      calendar.animate([{ opacity: 1 }, { opacity: 0 }], { duration }).finished,
      dayPage.animate([{ opacity: 0 }, { opacity: 1 }], { duration }).finished
    ]).catch((error) => {
      if (id === transitionId) console.error("Could not complete the transition:", error);
    });
  } else {
    const from = button.querySelector(".door-cover").getBoundingClientRect();
    const target = dayPage.querySelector(".song-cover").getBoundingClientRect();
    clone = document.createElement("img");
    clone.src = day.songs[0].cover;
    clone.className = "zoom-cover";
    Object.assign(clone.style, {
      left: `${target.left}px`, top: `${target.top}px`,
      width: `${target.width}px`, height: `${target.height}px`
    });
    document.body.append(clone);
    dayPage.classList.add("zooming");
    const transform = `translate(${from.left - target.left}px, ${from.top - target.top}px) scale(${from.width / target.width}, ${from.height / target.height})`;
    await Promise.all([
      clone.animate([{ transform }, { transform: "none" }], { duration: 700, easing: "ease-in-out" }).finished,
      calendar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700 }).finished,
      dayPage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 }).finished
    ]).catch((error) => {
      if (id === transitionId) console.error("Could not complete the transition:", error);
    });
    dayPage.classList.remove("zooming");
  }
  if (id === transitionId) finishOpening(day);
}

document.addEventListener("click", (event) => {
  if (days && syncPreviewMode()) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (state !== "opening" && state !== "zooming") return;
  event.preventDefault();
  event.stopPropagation();
  if (activeDay) finishOpening(activeDay);
}, true);

function applyRoute() {
  syncPreviewMode();
  cancelTransition();
  const match = /^#day-(\d{1,2})$/.exec(location.hash);
  if (!match) {
    showCalendar();
    return;
  }
  const day = days.get(Number(match[1]));
  if (!day || !canOpenDate(day.date)) {
    history.replaceState(null, "", location.pathname + location.search);
    showCalendar();
    showToast(day ? futureMessage(day) : "Dieses Türchen konnte nicht gefunden werden.");
    return;
  }
  if (state === "idle") savedScroll = window.scrollY;
  if (!getOpened(storageId())[day.day]) markOpened(storageId(), day.day);
  setDoorOpened(calendar.querySelector(`[data-day="${day.day}"]`), true);
  showDay(day);
}

async function init() {
  try {
    const ids = new URLSearchParams(location.search).getAll("calendar");
    if (ids.length !== 1 || !/^[a-z0-9-]+$/.test(ids[0])) throw new Error("Invalid calendar ID");
    const registry = await loadJSON("data/calendars.json");
    if (!registry || typeof registry !== "object" || Array.isArray(registry) ||
        !Object.prototype.hasOwnProperty.call(registry, ids[0]) || typeof registry[ids[0]] !== "string" ||
        !/^data\/calendars\/[a-z0-9-]+\.json$/.test(registry[ids[0]])) {
      throw new Error("Calendar not found");
    }
    calendarId = ids[0];
    const [data, layout] = await Promise.all([loadJSON(registry[calendarId]), loadJSON("data/layout.json")]);
    validateCalendar(data);
    validateLayout(layout);
    days = new Map(data.days.map((day) => [day.day, day]));
    previewMode = isPreviewMode();
    makeCalendar(data, layout);
    addEventListener("popstate", applyRoute);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        syncPreviewMode();
        scheduleDateRefresh();
      }
    });
    addEventListener("focus", () => {
      syncPreviewMode();
      scheduleDateRefresh();
    });
    scheduleDateRefresh();
    applyRoute();
  } catch (error) {
    console.error("Could not open calendar:", error);
    errorBox.textContent = "Dieser Kalender konnte nicht geöffnet werden. Bitte überprüfe den Link und versuche es erneut.";
    errorBox.hidden = false;
  }
}

init();
