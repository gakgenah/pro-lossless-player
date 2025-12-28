const audio = document.getElementById("audio");
const files = document.getElementById("files");
const playlistUI = document.getElementById("playlist");

const cover = document.getElementById("cover");
const titleUI = document.getElementById("title");
const artistUI = document.getElementById("artist");
const albumUI = document.getElementById("album");
const hiresUI = document.getElementById("hires");

let playlist = [];
let index = 0;

/* ========= PLAYLIST ========= */
files.onchange = e => {
  playlist = [...e.target.files];
  playlistUI.innerHTML = "";

  playlist.forEach((f, i) => {
    const li = document.createElement("li");
    li.textContent = f.name;
    li.onclick = () => playTrack(i);
    playlistUI.appendChild(li);
  });
};

/* ========= AUTO COVER LOGIC ========= */
async function playTrack(i) {
  index = i;
  const file = playlist[i];

  audio.src = URL.createObjectURL(file);
  audio.play();

  const meta = await musicMetadata.parseBlob(file);

  titleUI.textContent  = meta.common.title  || file.name;
  artistUI.textContent = meta.common.artist || "Unknown Artist";
  albumUI.textContent  = meta.common.album  || "Unknown Album";

  /* --- 1. EMBEDDED COVER (OFFLINE) --- */
  if (meta.common.picture && meta.common.picture.length > 0) {
    const pic = meta.common.picture[0];
    cover.src = URL.createObjectURL(
      new Blob([pic.data], { type: pic.format })
    );
  } else {
    /* --- 2. ONLINE FALLBACK (AUTO) --- */
    fetchOnlineCover(
      meta.common.artist,
      meta.common.album
    );
  }

  /* --- HI-RES INDICATOR --- */
  const bits = meta.format.bitsPerSample || 16;
  const rate = meta.format.sampleRate || 44100;

  hiresUI.textContent =
    (bits >= 24 || rate >= 96000)
      ? `HI-RES ${bits}-bit / ${rate/1000}kHz`
      : "LOSSLESS";
}

/* ========= ONLINE COVER FETCH ========= */
async function fetchOnlineCover(artist, album) {
  if (!artist || !album) {
    cover.src = "default-cover.jpg";
    return;
  }

  try {
    // Search release via MusicBrainz
    const q = encodeURIComponent(`artist:${artist} AND release:${album}`);
    const res = await fetch(
      `https://musicbrainz.org/ws/2/release/?query=${q}&fmt=json&limit=1`
    );
    const data = await res.json();

    if (!data.releases || !data.releases.length) {
      cover.src = "default-cover.jpg";
      return;
    }

    const mbid = data.releases[0].id;

    // Cover Art Archive
    cover.src = `https://coverartarchive.org/release/${mbid}/front-500`;
  } catch (e) {
    cover.src = "default-cover.jpg";
  }
}
