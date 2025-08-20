// ========= Sélecteurs =========
const $ = (s) => document.querySelector(s);

const audio     = $("#audio");
const cover     = $("#cover");
const titleEl   = $("#song-title");
const artistEl  = $("#artist-name");
const progress  = $("#progress");

const btnPlay   = $("#btn-play");
const btnPause  = $("#btn-pause");
const btnNext   = $("#btn-next");

const topStrip  = $("#top-tracks");
const searchFrm = $("#search-form");
const searchInp = $("#search-input");

// ========= État =========
const state = {
  tracks: [],   // {title, artist, preview, cover}
  index: 0
};

// ========= UI =========
function renderTop(tracks){
  topStrip.innerHTML = "";
  // la consigne dit 5 pochettes
  tracks.slice(0, 5).forEach((t, i) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="${t.cover}" alt="Pochette album" />
      <p class="title">${t.title}</p>
      <p class="artist">${t.artist}</p>
    `;
    card.addEventListener("click", () => {
      state.index = i;
      loadCurrent();
      audio.play(); // clic utilisateur => OK pour lancer l'audio
    });
    topStrip.appendChild(card);
  });
}

function loadCurrent(){
  const t = state.tracks[state.index];
  if(!t) return;

  // Image avec fallback SVG si aucune image Deezer
  cover.src = t.cover || "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(`
      <svg xmlns='http://www.w3.org/2000/svg' width='500' height='500'>
        <rect width='100%' height='100%' fill='#141b2e'/>
        <text x='50%' y='50%' fill='#94a3b8' font-size='20' text-anchor='middle' dominant-baseline='middle'>
          Aucune image
        </text>
      </svg>
    `);

  titleEl.textContent  = t.title  || "Titre";
  artistEl.textContent = t.artist || "Artiste";
  audio.src            = t.preview || "";
  progress.value       = 0;
}

function play(){ if(audio.src) audio.play(); }
function pause(){ audio.pause(); }
function next(){
  if(state.tracks.length === 0) return;
  state.index = (state.index + 1) % state.tracks.length;
  loadCurrent();
  audio.play();
}

// ========= Événements =========
btnPlay.addEventListener("click", play);
btnPause.addEventListener("click", pause);
btnNext.addEventListener("click", next);

audio.addEventListener("timeupdate", () => {
  if(!audio.duration) return;
  progress.value = Math.floor((audio.currentTime / audio.duration) * 100);
});

progress.addEventListener("input", () => {
  if(!audio.duration) return;
  const pct = Number(progress.value) / 100;
  audio.currentTime = audio.duration * pct;
});

searchFrm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = (searchInp.value || "lofi").trim();
  fetchSongs(q); // récupère les morceaux (fidèle à la consigne)
});

// ========= Récupération Deezer (même pattern que la consigne, avec proxy CORS) =========
function fetchSongs(query = "lofi"){
  // NOTE: Deezer n’a pas de CORS → on met un petit proxy côté client
  fetch(`https://cors.isomorphic-git.org/https://api.deezer.com/search?q=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then(data => {
      const songs = (data.data || []).map(track => ({
        title: track.title,
        artist: track.artist?.name,
        preview: track.preview, // extrait 30s
        // images grandes → medium → petite
        cover: track.album?.cover_xl || track.album?.cover_big || track.album?.cover_medium || track.album?.cover || ""
      })).filter(s => !!s.preview);

      if (!songs.length) throw new Error("Aucun extrait audio trouvé.");

      state.tracks = songs;
      state.index = 0;
      renderTop(songs);
      loadCurrent();
      // pas d'auto-play ici (autoplay bloqué) → clic Play ou pochette
    })
    .catch(err => {
      console.error("Erreur Deezer/CORS :", err?.message || err);
      alert("Impossible de récupérer les titres (CORS/réseau). Essaie un autre mot-clé (ex: pop, rock).");
    });
}

// ========= Boot =========
fetchSongs("lofi"); // charge des titres + affiche les images
