const form = document.querySelector("#builderForm");
const player = document.querySelector("#player");
const previewFrame = document.querySelector("#previewFrame");
const statusBox = document.querySelector("#status");
const openLink = document.querySelector("#openLink");
const generatedUrl = document.querySelector("#generatedUrl");
const generatedHtml = document.querySelector("#generatedHtml");
const tvFields = document.querySelector("#tvFields");
const eventLog = document.querySelector("#eventLog");
const searchForm = document.querySelector("#searchForm");
const searchStatus = document.querySelector("#searchStatus");
const searchResults = document.querySelector("#searchResults");
const selectedCallBox = document.querySelector("#selectedCallBox");
const selectedCall = document.querySelector("#selectedCall");

const fields = {
  mediaType: document.querySelectorAll('input[name="mediaType"]'),
  tmdbId: document.querySelector("#tmdbId"),
  season: document.querySelector("#season"),
  episode: document.querySelector("#episode"),
  colorPicker: document.querySelector("#colorPicker"),
  colorText: document.querySelector("#colorText"),
  autoPlay: document.querySelector("#autoPlay"),
  nextEpisode: document.querySelector("#nextEpisode"),
  episodeSelector: document.querySelector("#episodeSelector"),
  progress: document.querySelector("#progress"),
};

const searchFields = {
  query: document.querySelector("#searchQuery"),
};

const copyButtons = document.querySelectorAll("[data-copy-target]");
const swatches = document.querySelectorAll("[data-color]");
const tvOnlyControls = document.querySelectorAll(".tv-only");
const clearEvents = document.querySelector("#clearEvents");
const sampleMovie = document.querySelector("#sampleMovie");
const sampleTv = document.querySelector("#sampleTv");

let searchController = null;

function getMediaType() {
  return document.querySelector('input[name="mediaType"]:checked').value;
}

function cleanInteger(value) {
  const text = String(value || "").trim();
  return /^\d+$/.test(text) && Number(text) > 0 ? text : "";
}

function cleanOptionalNumber(value) {
  const text = String(value || "").trim();
  return text === "" || (/^\d+$/.test(text) && Number(text) >= 0) ? text : null;
}

function cleanColor(value) {
  return String(value || "")
    .trim()
    .replace(/^#/, "")
    .toLowerCase();
}

function isValidColor(value) {
  return /^[0-9a-f]{6}$/i.test(value);
}

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
  previewFrame.classList.toggle("invalid", isError);
}

function updateColorControls(color) {
  const cleaned = cleanColor(color);
  fields.colorText.value = cleaned;

  if (isValidColor(cleaned)) {
    fields.colorPicker.value = `#${cleaned}`;
  }

  swatches.forEach((swatch) => {
    swatch.classList.toggle("active", swatch.dataset.color === cleaned);
  });
}

function getConfig() {
  const mediaType = getMediaType();
  const tmdbId = cleanInteger(fields.tmdbId.value);
  const season = cleanInteger(fields.season.value);
  const episode = cleanInteger(fields.episode.value);
  const color = cleanColor(fields.colorText.value);
  const progress = cleanOptionalNumber(fields.progress.value);

  return {
    mediaType,
    tmdbId,
    season,
    episode,
    color,
    progress,
    autoPlay: fields.autoPlay.checked,
    nextEpisode: fields.nextEpisode.checked,
    episodeSelector: fields.episodeSelector.checked,
  };
}

function validate(config) {
  if (!config.tmdbId) {
    return "Enter a valid numeric TMDB ID.";
  }

  if (config.mediaType === "tv" && !config.season) {
    return "Enter a valid season number.";
  }

  if (config.mediaType === "tv" && !config.episode) {
    return "Enter a valid episode number.";
  }

  if (config.color && !isValidColor(config.color)) {
    return "Enter a 6-character hex color, such as 0dcaf0.";
  }

  if (config.progress === null) {
    return "Start time must be zero or a positive whole number.";
  }

  return "";
}

function buildUrl(config) {
  const base =
    config.mediaType === "movie"
      ? `https://www.vidking.net/embed/movie/${config.tmdbId}`
      : `https://www.vidking.net/embed/tv/${config.tmdbId}/${config.season}/${config.episode}`;

  const params = new URLSearchParams();

  if (config.color) {
    params.set("color", config.color);
  }

  if (config.autoPlay) {
    params.set("autoPlay", "true");
  }

  if (config.mediaType === "tv" && config.nextEpisode) {
    params.set("nextEpisode", "true");
  }

  if (config.mediaType === "tv" && config.episodeSelector) {
    params.set("episodeSelector", "true");
  }

  if (config.progress) {
    params.set("progress", config.progress);
  }

  const queryString = params.toString();
  return queryString ? `${base}?${queryString}` : base;
}

function buildHtml(url) {
  return `<iframe src="${url}" width="100%" height="600" frameborder="0" allowfullscreen></iframe>`;
}

function updateTvControls(mediaType) {
  const isTv = mediaType === "tv";
  tvFields.hidden = !isTv;

  tvOnlyControls.forEach((control) => {
    const input = control.querySelector("input");
    control.classList.toggle("disabled", !isTv);
    input.disabled = !isTv;
    if (!isTv) {
      input.checked = false;
    }
  });
}

function render() {
  const config = getConfig();
  updateTvControls(config.mediaType);
  updateColorControls(config.color);

  const error = validate(config);
  if (error) {
    setStatus(error, true);
    generatedUrl.value = "";
    generatedHtml.value = "";
    openLink.href = "#";
    syncSelectedCall();
    return;
  }

  const url = buildUrl(config);
  const html = buildHtml(url);

  player.src = url;
  openLink.href = url;
  generatedUrl.value = url;
  generatedHtml.value = html;
  syncSelectedCall();
  setStatus("Preview updated.");
}

function syncSelectedCall() {
  if (selectedCallBox.hidden) {
    return;
  }

  selectedCall.textContent = generatedUrl.value || "Update the fields to build a valid embed call.";
}

async function copyText(value, button) {
  if (!value) {
    return;
  }

  const original = button.textContent;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    } else {
      const temp = document.createElement("textarea");
      temp.value = value;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      temp.remove();
    }

    button.textContent = "Copied";
  } catch (error) {
    button.textContent = "Copy failed";
  } finally {
    window.setTimeout(() => {
      button.textContent = original;
    }, 1300);
  }
}

function formatPlayerEvent(payload) {
  const data = payload && payload.data ? payload.data : payload;
  const eventName = data.event || payload.type || "message";
  const parts = [];

  if (Number.isFinite(data.progress)) {
    parts.push(`${data.progress.toFixed(1)}%`);
  }

  if (Number.isFinite(data.currentTime)) {
    parts.push(`${Math.round(data.currentTime)}s`);
  }

  if (data.mediaType) {
    parts.push(data.mediaType);
  }

  if (data.season && data.episode) {
    parts.push(`S${data.season} E${data.episode}`);
  }

  return {
    name: eventName,
    meta: parts.join(" | "),
    raw: JSON.stringify(payload),
  };
}

function addEventLog(payload) {
  const firstItem = eventLog.querySelector("li");
  if (firstItem && firstItem.textContent === "No player events yet.") {
    eventLog.innerHTML = "";
  }

  const event = formatPlayerEvent(payload);
  const item = document.createElement("li");
  const name = document.createElement("div");
  const meta = document.createElement("div");

  name.className = "event-name";
  name.textContent = event.name;
  meta.className = "event-meta";
  meta.textContent = event.meta || event.raw;

  item.append(name, meta);
  eventLog.prepend(item);

  while (eventLog.children.length > 12) {
    eventLog.lastElementChild.remove();
  }
}

function parseMessageData(data) {
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch (error) {
      return null;
    }
  }

  if (typeof data === "object" && data !== null) {
    return data;
  }

  return null;
}

function getSearchType() {
  return document.querySelector('input[name="searchType"]:checked').value;
}

function setSearchStatus(message, isError = false) {
  searchStatus.textContent = message;
  searchStatus.classList.toggle("error", isError);
}

function formatYear(date) {
  const match = String(date || "").match(/\d{4}/);
  return match ? match[0] : "";
}

function buildWikidataSearchRequest(query) {
  const url = new URL("https://www.wikidata.org/w/api.php");
  url.searchParams.set("action", "wbsearchentities");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");
  url.searchParams.set("language", "en");
  url.searchParams.set("uselang", "en");
  url.searchParams.set("type", "item");
  url.searchParams.set("limit", "20");
  url.searchParams.set("search", query);
  return url;
}

function buildWikidataEntityRequest(ids) {
  const url = new URL("https://www.wikidata.org/w/api.php");
  url.searchParams.set("action", "wbgetentities");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");
  url.searchParams.set("languages", "en");
  url.searchParams.set("props", "claims|labels|descriptions");
  url.searchParams.set("ids", ids.join("|"));
  return url;
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Search returned ${response.status}`);
  }

  return response.json();
}

function getClaimValues(entity, property) {
  return (entity.claims?.[property] || [])
    .map((claim) => claim.mainsnak?.datavalue?.value)
    .filter(Boolean);
}

function getStringClaim(entity, property) {
  const value = getClaimValues(entity, property)[0];
  return value ? String(value) : "";
}

function getTimeClaim(entity, property) {
  const value = getClaimValues(entity, property)[0];
  return value?.time ? String(value.time).replace(/^\+/, "") : "";
}

function getCommonsImageUrl(entity) {
  const filename = getStringClaim(entity, "P18");

  if (!filename) {
    return "";
  }

  return `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(filename)}?width=92`;
}

function normalizeWikidataEntity(hit, entity, requestedType) {
  const results = [];
  const movieId = getStringClaim(entity, "P4947");
  const tvId = getStringClaim(entity, "P4983");
  const title = entity.labels?.en?.value || hit.label || "Untitled";
  const description = entity.descriptions?.en?.value || hit.description || "";
  const date =
    getTimeClaim(entity, "P577") ||
    getTimeClaim(entity, "P580") ||
    getTimeClaim(entity, "P571");
  const imageUrl = getCommonsImageUrl(entity);

  if ((requestedType === "multi" || requestedType === "movie") && movieId) {
    results.push({
      id: movieId,
      mediaType: "movie",
      title,
      date,
      description,
      imageUrl,
      sourceId: hit.id,
    });
  }

  if ((requestedType === "multi" || requestedType === "tv") && tvId) {
    results.push({
      id: tvId,
      mediaType: "tv",
      title,
      date,
      description,
      imageUrl,
      sourceId: hit.id,
    });
  }

  return results;
}

async function searchByName(query, type, signal) {
  const searchPayload = await fetchJson(buildWikidataSearchRequest(query), signal);
  const hits = (searchPayload.search || []).filter((hit) => hit.id);
  const ids = hits.map((hit) => hit.id);

  if (!ids.length) {
    return [];
  }

  const entityPayload = await fetchJson(buildWikidataEntityRequest(ids), signal);
  const entities = entityPayload.entities || {};

  return hits
    .flatMap((hit) => normalizeWikidataEntity(hit, entities[hit.id] || {}, type))
    .slice(0, 8);
}

function renderSearchResults(results) {
  searchResults.innerHTML = "";

  if (!results.length) {
    const empty = document.createElement("li");
    empty.className = "search-empty";
    empty.textContent = "No movie or TV matches with a TMDB ID found.";
    searchResults.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  results.forEach((result) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const poster = document.createElement("span");
    const content = document.createElement("span");
    const title = document.createElement("span");
    const meta = document.createElement("span");

    button.type = "button";
    button.className = "search-result";
    button.dataset.id = result.id;
    button.dataset.mediaType = result.mediaType;
    button.dataset.title = result.title || "Untitled";

    poster.className = "result-poster";
    if (result.imageUrl) {
      poster.style.backgroundImage = `url("${result.imageUrl}")`;
    } else {
      poster.textContent = result.mediaType === "movie" ? "M" : "TV";
    }

    content.className = "result-content";
    title.className = "result-title";
    title.textContent = result.title || "Untitled";
    meta.className = "result-meta";
    meta.textContent = [
      result.mediaType === "movie" ? "Movie" : "TV Series",
      formatYear(result.date),
      `TMDB ${result.id}`,
      result.description,
    ]
      .filter(Boolean)
      .join(" | ");

    content.append(title, meta);
    button.append(poster, content);
    item.append(button);
    fragment.append(item);
  });

  searchResults.append(fragment);
}

async function searchCatalog(event) {
  event.preventDefault();

  const query = searchFields.query.value.trim();
  const type = getSearchType();

  if (!query) {
    setSearchStatus("Enter a title.", true);
    return;
  }

  if (searchController) {
    searchController.abort();
  }

  searchController = new AbortController();
  setSearchStatus("Searching...");
  searchResults.innerHTML = "";
  selectedCallBox.hidden = true;
  selectedCall.textContent = "";

  try {
    const results = await searchByName(query, type, searchController.signal);

    renderSearchResults(results);
    setSearchStatus(`${results.length} result${results.length === 1 ? "" : "s"}.`);
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }

    renderSearchResults([]);
    setSearchStatus(error.message || "Search failed.", true);
  }
}

function selectSearchResult(target) {
  const result = target.closest(".search-result");

  if (!result) {
    return;
  }

  const mediaType = result.dataset.mediaType;
  const id = result.dataset.id;
  const title = result.dataset.title;

  document.querySelector(`input[name="mediaType"][value="${mediaType}"]`).checked = true;
  fields.tmdbId.value = id;
  fields.autoPlay.checked = true;
  fields.progress.value = "";

  if (mediaType === "tv") {
    fields.season.value = "1";
    fields.episode.value = "1";
    fields.nextEpisode.checked = true;
    fields.episodeSelector.checked = true;
  } else {
    fields.nextEpisode.checked = false;
    fields.episodeSelector.checked = false;
  }

  selectedCallBox.hidden = false;
  render();
  setSearchStatus(
    mediaType === "tv"
      ? `Selected ${title}. Starting at season 1 episode 1.`
      : `Selected ${title} and started the player.`
  );
}

form.addEventListener("input", render);
form.addEventListener("change", render);
searchForm.addEventListener("submit", searchCatalog);
searchResults.addEventListener("click", (event) => selectSearchResult(event.target));

fields.colorPicker.addEventListener("input", (event) => {
  updateColorControls(event.target.value);
  render();
});

swatches.forEach((swatch) => {
  swatch.addEventListener("click", () => {
    updateColorControls(swatch.dataset.color);
    render();
  });
});

copyButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(`#${button.dataset.copyTarget}`);
    copyText(target.value, button);
  });
});

sampleMovie.addEventListener("click", () => {
  document.querySelector('input[name="mediaType"][value="movie"]').checked = true;
  fields.tmdbId.value = "1078605";
  fields.progress.value = "";
  fields.autoPlay.checked = false;
  fields.nextEpisode.checked = false;
  fields.episodeSelector.checked = false;
  updateColorControls("");
  render();
});

sampleTv.addEventListener("click", () => {
  document.querySelector('input[name="mediaType"][value="tv"]').checked = true;
  fields.tmdbId.value = "119051";
  fields.season.value = "1";
  fields.episode.value = "8";
  fields.autoPlay.checked = true;
  fields.nextEpisode.checked = true;
  fields.episodeSelector.checked = true;
  updateColorControls("e50914");
  render();
});

clearEvents.addEventListener("click", () => {
  eventLog.innerHTML = "<li>No player events yet.</li>";
});

window.addEventListener("message", (event) => {
  const payload = parseMessageData(event.data);

  if (!payload) {
    return;
  }

  if (payload.type === "PLAYER_EVENT" || payload.event || payload.data?.event) {
    addEventLog(payload);
  }
});

render();
