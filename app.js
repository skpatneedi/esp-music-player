// NEON AUDIO — Firebase web client
// Fill in firebaseConfig with your Firebase Web App configuration.
// Do not put passwords, service-account keys, or private tokens in this file.

const firebaseConfig = {
  apiKey: "AIzaSyA0aFuzjY587QWEsDM8vGVQFOYGkPWdr5w",
  authDomain: "music-868a8.firebaseapp.com",
  databaseURL: "https://music-868a8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "music-868a8",
  storageBucket: "music-868a8.firebasestorage.app",
  messagingSenderId: "323286903200",
  appId: "1:323286903200:web:36efbfb2a000c49b9e9cc5"
};

const loginView = document.getElementById("login-view");
const playerView = document.getElementById("player-view");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");
const actionMessage = document.getElementById("action-message");
const cloudLabel = document.getElementById("cloud-label");
const cloudPill = document.querySelector(".cloud-pill");
const deviceDot = document.getElementById("device-dot");
const deviceLabel = document.getElementById("device-label");
const disc = document.getElementById("disc");

let db = null;
let auth = null;
let commandRef = null;
let statusRef = null;
let volumeTimer = null;

function showMessage(el, text, isError = false) {
  el.textContent = text;
  el.classList.toggle("error", isError);
}

function configIsReady() {
  return Object.values(firebaseConfig).every(v =>
    typeof v === "string" && v.length > 0 && !v.startsWith("PASTE_")
  );
}

if (!configIsReady()) {
  showMessage(loginMessage, "Setup required: add your Firebase Web App config in app.js.", true);
  document.getElementById("login-form").querySelector("button").disabled = true;
} else {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.database();
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) return;
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  showMessage(loginMessage, "Signing in...");
  try {
    await auth.signInWithEmailAndPassword(email, password);
    showMessage(loginMessage, "");
  } catch (error) {
    showMessage(loginMessage, error.message, true);
  }
});

document.getElementById("logout").addEventListener("click", async () => {
  if (auth) await auth.signOut();
});

auth?.onAuthStateChanged(user => {
  loginView.hidden = !!user;
  playerView.hidden = !user;
  if (user) {
    cloudPill.classList.add("online");
    cloudLabel.textContent = "FIREBASE AUTHENTICATED";
    attachDatabaseListeners();
    showMessage(actionMessage, "Connected to cloud. Waiting for ESP8266...");
  } else {
    cloudPill.classList.remove("online");
    cloudLabel.textContent = "CLOUD DISCONNECTED";
    detachDatabaseListeners();
  }
});

function attachDatabaseListeners() {
  commandRef = db.ref("musicPlayer/command");
  statusRef = db.ref("musicPlayer/status");
  statusRef.on("value", snapshot => {
    const status = snapshot.val() || {};
    const online = status.online === true;
    deviceDot.parentElement.classList.toggle("online", online);
    deviceLabel.textContent = online ? "DEVICE ONLINE" : "DEVICE OFFLINE";
    document.getElementById("song-label").textContent =
      status.currentSong ? `TRACK ${status.currentSong}` : "TRACK —";
    document.getElementById("playback-label").textContent =
      status.playing === true ? "PLAYING" : status.playing === false ? "PAUSED / IDLE" : "Waiting for device status";
    if (Number.isFinite(status.volume)) {
      document.getElementById("volume").value = status.volume;
      document.getElementById("volume-value").innerHTML = `${status.volume} <small>/ 30</small>`;
    }
    disc.classList.toggle("spinning", status.playing === true);
  }, error => showMessage(actionMessage, error.message, true));
}

function detachDatabaseListeners() {
  if (statusRef) statusRef.off();
  if (commandRef) commandRef.off();
  statusRef = null;
  commandRef = null;
}

async function sendCommand(action, extra = {}) {
  if (!auth?.currentUser || !commandRef) {
    showMessage(actionMessage, "Please sign in first.", true);
    return;
  }
  try {
    const payload = {
      id: Date.now(),
      action,
      song: Number(extra.song || 0),
      volume: Number(extra.volume ?? document.getElementById("volume").value),
      requestedAt: firebase.database.ServerValue.TIMESTAMP
    };
    await commandRef.set(payload);
    showMessage(actionMessage, `Command sent: ${action.toUpperCase()}`);
  } catch (error) {
    showMessage(actionMessage, error.message, true);
  }
}

document.querySelectorAll("[data-action]").forEach(button => {
  button.addEventListener("click", () => sendCommand(button.dataset.action));
});

document.getElementById("play-song").addEventListener("click", () => {
  const song = Number(document.getElementById("song-number").value);
  if (!Number.isInteger(song) || song < 1 || song > 9999) {
    showMessage(actionMessage, "Enter a song number from 1 to 9999.", true);
    return;
  }
  sendCommand("song", { song });
});

document.getElementById("volume").addEventListener("input", event => {
  const volume = Number(event.target.value);
  document.getElementById("volume-value").innerHTML = `${volume} <small>/ 30</small>`;
  clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => sendCommand("volume", { volume }), 250);
});
