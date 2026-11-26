function image(src, className) {
  const element = document.createElement("img");
  element.src = src;
  element.className = className;
  element.alt = "";
  element.draggable = false;
  return element;
}

export function createDoor(dayData, layout, isOpened, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "door";
  button.style.setProperty("--x", `${layout.x}%`);
  button.style.setProperty("--dy", `${layout.dy}px`);
  button.style.setProperty("--rot", `${layout.rot}deg`);
  button.dataset.day = dayData.day;

  const interior = image("assets/door-interior.svg", "door-interior");
  const frame = image("assets/door-frame.svg", "door-frame");
  const leaf = document.createElement("span");
  leaf.className = "door-leaf";
  leaf.append(image(`assets/door-leaf-${layout.variant}.svg`, "leaf-image"));
  const number = document.createElement("span");
  number.className = "door-number";
  number.textContent = dayData.day;
  leaf.append(number);
  button.append(interior);
  if (dayData.songs[0].type !== "spotify-embed") {
    button.append(image(dayData.songs[0].cover, "door-cover"));
  }
  button.append(frame, leaf);
  if (dayData.songs.length > 1) {
    const badge = document.createElement("span");
    badge.className = "door-badge";
    badge.textContent = `+${dayData.songs.length - 1}`;
    button.append(badge);
  }
  setDoorOpened(button, isOpened);
  button.addEventListener("click", () => onClick(dayData, button));

  let timer;
  let start;
  const clearPress = () => {
    clearTimeout(timer);
    button.classList.remove("pressed");
    start = null;
  };
  button.addEventListener("pointerdown", (event) => {
    start = { x: event.clientX, y: event.clientY };
    timer = setTimeout(() => button.classList.add("pressed"), 80);
  });
  button.addEventListener("pointermove", (event) => {
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) clearPress();
  });
  button.addEventListener("pointerup", clearPress);
  button.addEventListener("pointercancel", clearPress);
  button.addEventListener("pointerleave", clearPress);
  return button;
}

export function setDoorOpened(button, opened) {
  button.classList.toggle("opened", opened);
  button.setAttribute("aria-label", `Türchen ${button.dataset.day}, ${opened ? "geöffnet" : "geschlossen"}`);
}
