import {createReceiver} from "./fmstudio/receiver/engine.mjs";
import {STREAM_BASE, safeArt, streamForStation} from "./fmstudio/receiver/core.mjs";

const el = id => document.getElementById(id);
const directory = el("directory"), dialog = document.querySelector("dialog");
if (dialog.showModal) {
  const home = directory.parentNode;
  const close = directory.querySelector("[data-close]");
  document.querySelectorAll("[data-open]").forEach(link => link.onclick = event => {
    event.preventDefault();
    dialog.append(directory);
    close.hidden = false;
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  close.onclick = () => dialog.close();
  dialog.onclose = () => { close.hidden = true; home.append(directory); };
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
}

const audio = new Audio();
audio.preload = "none";
const modes = {one: "Station One", night: "Night Shift", road: "Road Shuffle"};
const covers = {one: "rainy-song", night: "basil", road: "thyme"};
const buttons = [...document.querySelectorAll("[data-tune]")];
const cloud = STREAM_BASE + "/autopilot/station-one/";
const rotation = new URL("./fm/rotation.json", document.baseURI);
const catalog = fetch(rotation).then(r => r.json()).catch(() => null);
let mode, local, run = 0, wanted = false, song, previous, bag = [], retryTimer;
let fallbackStart = 0, cloudTimer, scheduled;
const onCloud = () => receiver.state.stationId === "night" && receiver.state.mode === "hls";
async function readSchedule(n) {
  try {
    const r = await fetch(cloud + "now-playing", {cache: "no-store", signal: AbortSignal.timeout(7000)});
    const data = r.ok ? await r.json() : null;
    if (n !== run || !onCloud() || !wanted) return;
    scheduled = data?.on_air === true && data?.track?.id && typeof data.track.title === "string"
      ? {title: data.track.title.slice(0,160), artist: String(data.track.artist || "").slice(0,160)} : null;
  } catch { if (n === run) scheduled = null; }
  if (n === run && onCloud() && wanted) updateRadio(receiver.state);
}
const receiver = createReceiver(audio, updateRadio, id => id === "night"
  ? {hls: cloud + "live.m3u8", status: cloud + "status", longwave: mode === "one" ? STREAM_BASE + "/live.mp3" : null}
  : {...streamForStation(id), longwave:null});

function paint(status, track) {
  el("player").hidden = !mode;
  for (const button of buttons) {
    const id = button.dataset.tune;
    const active = id === mode && wanted;
    button.setAttribute("aria-pressed", String(active));
    button.querySelector("use").setAttribute("href", active ? "#pause" : id === "road" ? "#shuffle" : "#play");
    const label = button.querySelector("span");
    if (label) label.textContent = active ? "Pause" : id === "road" ? modes.road : "Listen live";
    button.setAttribute("aria-label", (active ? "Pause " : "Play ") + modes[id]);
  }
  if (!mode) return;
  el("toggle").setAttribute("aria-label", wanted ? "Pause" : "Play");
  el("toggle").querySelector("use").setAttribute("href", wanted ? "#pause" : "#play");
  el("next").hidden = mode !== "road";
  el("return").hidden = mode === "one" && !local;
  el("state").textContent = status;
  const title = track?.title || modes[mode];
  const artist = track?.artist || "";
  el("song").textContent = [title, artist && artist !== "HUMKIN" ? artist : ""].filter(Boolean).join(" · ");
  el("song").title = el("song").textContent;
  const cover = "./postcards/" + covers[mode] + ".webp";
  const art = track?.artwork ? (local ? new URL(track.artwork, rotation).href : safeArt(track.artwork)) : cover;
  el("art").onerror = () => { el("art").onerror = null; el("art").src = cover; };
  if (el("art").getAttribute("src") !== art) el("art").src = art;
  if ("mediaSession" in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({title, artist: artist || "HUMKIN",
      album: modes[mode], artwork: [{src: new URL(art, document.baseURI).href}]});
  }
}
function failed(message = "Try again") {
  wanted = false;
  clearTimeout(retryTimer);
  paint(message, song);
}
function updateRadio(state) {
  if (!mode || local || state.mode === "idle" || !wanted) return;
  if (state.mode === "unavailable") {
    if (mode === "one" && !document.hidden) {
      if (state.stationId === "station-one") {
        // The cloud program also carries Station One when the home transmitter sleeps.
        return tuneCloud();
      }
      local = "clock";
      receiver.stop();
      playLocal(++run);
    } else failed("Off air · Retry");
    return;
  }
  if (state.status.startsWith("Tap Play")) return failed("Tap play");
  const status = state.playing ? (state.mode === "longwave" ? "Backup" : modes[mode])
    : (state.status.startsWith("Buffer") ? "Buffering…" : "Tuning…");
  if (state.playing && onCloud() && !state.track)
    paint(scheduled ? "Cloud schedule" : "Cloud radio", scheduled);
  else paint(status, state.track);
}

async function playLocal(n) {
  const data = await catalog;
  if (n !== run || !wanted) return;
  if (!data?.tracks?.length) return failed("No tracks · Retry");
  const tracks = data.tracks;
  fallbackStart = 0;
  if (local === "clock") {
    // Last resort only. Never label this small browser rotation as live.
    const period = tracks.reduce((sum, track) => sum + track.duration, 0);
    let time = (Date.now() - Date.parse(data.synced_clock_epoch_utc)) / 1000;
    time = (time % period + period) % period;
    song = tracks.find(t => {
      if (time < t.duration) return true;
      time -= t.duration;
      return false;
    }) || tracks[0];
    fallbackStart = time;
  } else {
    if (!bag.length) {
      bag = [...tracks];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.at(-1) === previous) bag.unshift(bag.pop());
    }
    song = previous = bag.pop();
  }
  audio.src = new URL(song.src, rotation).href;
  paint("Loading…", song);
  audio.play().catch(() => { if (run === n && wanted) failed("Tap play"); });
}
audio.addEventListener("loadedmetadata", () => {
  if (local === "clock" && fallbackStart && fallbackStart < audio.duration) audio.currentTime = fallbackStart;
});
audio.addEventListener("playing", () => {
  if (!wanted) { audio.pause(); return; }
  clearTimeout(retryTimer);
  if (local) paint(local === "road" ? modes.road : "Backup rotation", song);
});
audio.addEventListener("ended", () => {
  if (local && wanted) playLocal(++run);
});
audio.addEventListener("error", () => {
  if (local && audio.getAttribute("src") && audio.error) failed("Cannot play · Retry");
});

function stop() {
  ++run;
  clearTimeout(retryTimer);
  clearInterval(cloudTimer);
  mode = local = song = scheduled = null;
  wanted = false;
  receiver.stop();
  paint();
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
}
function tuneCloud() {
  const n = run;
  receiver.tune("night");
  readSchedule(n);
  clearInterval(cloudTimer);
  cloudTimer = setInterval(() => {
    if (n !== run || !onCloud() || !wanted) clearInterval(cloudTimer);
    else if (!document.hidden) readSchedule(n);
  }, 20000);
}
function start(id) {
  stop();
  mode = id;
  wanted = true;
  paint("Tuning…");
  if (mode === "road") {
    local = "road";
    playLocal(run);
    return;
  }
  const n = run;
  const tune = () => {
    if (n !== run || !wanted) return;
    if (id === "one") receiver.tune("station-one"); else tuneCloud();
    retryTimer = setTimeout(() => {
      if (n !== run || !wanted || local || document.hidden || receiver.state.playing) return;
      receiver.stop();
      failed("No signal · Retry");
    }, 25000);
  };
  if (!window.Hls && !audio.canPlayType("application/vnd.apple.mpegurl") && document.readyState !== "complete") {
    const ready = () => { if (n === run) { clearTimeout(retryTimer); tune(); } };
    window.addEventListener("load", ready, {once:true});
    retryTimer = setTimeout(() => { window.removeEventListener("load", ready); tune(); }, 4000);
  } else tune();
}
function toggle() {
  if (!mode) return;
  if (wanted) {
    ++run;
    clearTimeout(retryTimer);
    wanted = false;
    if (local) audio.pause(); else receiver.pause();
    paint("Paused", song || receiver.state.track);
  } else if (local === "road" && song && !audio.error) {
    wanted = true;
    const n = ++run;
    audio.play().catch(() => { if (n === run) failed(); });
  } else start(mode);
}
buttons.forEach(b => b.onclick = () => b.dataset.tune === mode ? toggle() : start(b.dataset.tune));
el("toggle").onclick = toggle;
el("stop").onclick = stop;
el("next").onclick = () => start("road");
el("return").onclick = () => start("one");
el("volume").oninput = e => { audio.volume = Number(e.target.value); };
if ("mediaSession" in navigator) {
  for (const [action, handler] of Object.entries({
    play: () => { if (!wanted) toggle(); }, pause: () => { if (wanted) toggle(); }, stop
  })) {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
  }
}
window.addEventListener("pagehide", stop);
paint();
