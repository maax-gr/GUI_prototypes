export function createSongCard(song, index) {
  const card = document.createElement("article");
  card.className = "song-card";
  if (song.type === "spotify-embed") {
    const embed = document.createElement("iframe");
    embed.className = "spotify-embed";
    embed.src = song.spotifyUrl.replace("/track/", "/embed/track/");
    embed.title = `Spotify-Player für Lied ${index + 1}`;
    embed.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    embed.allowFullscreen = true;
    embed.loading = "lazy";
    card.append(embed);
    return card;
  }
  const link = document.createElement("a");
  link.className = "song-cover";
  link.href = song.spotifyUrl;
  link.target = "_blank";
  link.rel = "noopener";
  link.setAttribute("aria-label", `${song.title} von ${song.artist} in Spotify öffnen`);
  const cover = document.createElement("img");
  cover.src = song.cover;
  cover.alt = "";
  const play = document.createElement("img");
  play.src = "assets/icon-play.svg";
  play.className = "play-icon";
  play.alt = "";
  link.append(cover, play);
  card.append(link);
  for (const [field, className] of [["title", "song-title"], ["artist", "song-artist"], ["album", "song-album"]]) {
    const text = document.createElement("p");
    text.className = className;
    text.textContent = song[field];
    card.append(text);
  }
  return card;
}

export function renderDayPage(container, dayData, onBack) {
  container.replaceChildren();
  container.scrollTop = 0;
  const back = document.createElement("button");
  back.type = "button";
  back.className = "back";
  back.setAttribute("aria-label", "Zurück zum Kalender");
  const icon = document.createElement("img");
  icon.src = "assets/icon-back.svg";
  icon.alt = "";
  back.append(icon);
  back.addEventListener("click", onBack);
  container.append(back);

  const content = document.createElement("div");
  content.className = "day-content";
  const heading = document.createElement("h1");
  heading.className = "day-heading";
  heading.textContent = `${dayData.day}. Dezember`;
  content.append(heading);
  if (dayData.message) {
    const message = document.createElement("p");
    message.className = "day-message";
    message.textContent = dayData.message;
    content.append(message);
  }
  const row = document.createElement("div");
  row.className = `song-row songs-${dayData.songs.length}`;
  const hasEmbeds = dayData.songs.some((song) => song.type === "spotify-embed");
  if (hasEmbeds) row.classList.add("has-embeds");
  dayData.songs.forEach((song, index) => row.append(createSongCard(song, index)));
  content.append(row);
  if (dayData.songs.some((song) => song.type !== "spotify-embed")) {
    const caption = document.createElement("p");
    caption.className = "caption";
    caption.textContent = "Tippe auf ein Cover, um es in Spotify zu öffnen.";
    content.append(caption);
  }
  container.append(content);
}
