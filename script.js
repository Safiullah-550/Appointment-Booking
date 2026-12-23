// ===== SETTINGS: change these two lines =====
// Production chat URL of the n8n "When chat message received" node (workflow must be Active).
const WEBHOOK_URL = "https://safikhattak-550.app.n8n.cloud/webhook/db86cb24-c394-4733-858a-9af3240955bf/chat";
const WELCOME = "Assalam o Alaikum! I can book your appointment. Which day and time suit you?";
// ============================================

const fab = document.getElementById("chatFab");
const panel = document.getElementById("chatPanel");
const closeBtn = document.getElementById("chatClose");
const log = document.getElementById("chatLog");
const form = document.getElementById("chatForm");
const input = document.getElementById("chatInput");
const sendBtn = document.getElementById("chatSend");

// One id per browser tab, so n8n memory keeps this patient's chat together.
function getSessionId() {
  const fresh = Date.now().toString(36) + Math.random().toString(36).slice(2);
  try {
    let id = sessionStorage.getItem("clinicChatId");
    if (!id) {
      id = fresh;
      sessionStorage.setItem("clinicChatId", id);
    }
    return id;
  } catch (e) {
    return fresh;
  }
}
const sessionId = getSessionId();

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatText(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

function addMessage(role, text) {
  const el = document.createElement("div");
  el.className = "msg " + role;
  el.innerHTML = formatText(text);
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function showTyping() {
  const el = document.createElement("div");
  el.className = "msg bot typing";
  el.setAttribute("aria-label", "Assistant is typing");
  el.innerHTML = "<i></i><i></i><i></i>";
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function openChat() {
  panel.hidden = false;
  fab.setAttribute("aria-expanded", "true");
  if (!log.children.length) addMessage("bot", WELCOME);
  input.focus();
}

function closeChat() {
  panel.hidden = true;
  fab.setAttribute("aria-expanded", "false");
  fab.focus();
}

async function sendMessage(text) {
  addMessage("user", text);
  sendBtn.disabled = true;
  const typing = showTyping();

  try {
    if (WEBHOOK_URL.startsWith("PASTE_")) throw new Error("not-configured");

    const res = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sendMessage", sessionId: sessionId, chatInput: text })
    });
    if (!res.ok) throw new Error("HTTP " + res.status);

    const data = await res.json();
    const item = Array.isArray(data) ? data[0] : data;
    const reply = (item && (item.output || item.text || item.message)) || "";

    typing.remove();
    addMessage("bot", reply || "Sorry, I could not read the reply. Please send your message again.");
  } catch (err) {
    typing.remove();
    if (err.message === "not-configured") {
      addMessage("bot", "Setup needed: paste your n8n chat URL into WEBHOOK_URL at the top of script.js.");
    } else {
      addMessage("bot", "Sorry, the assistant cannot be reached right now. Please call the clinic to book.");
    }
    console.error("Chat error:", err);
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
}

fab.addEventListener("click", () => (panel.hidden ? openChat() : closeChat()));
closeBtn.addEventListener("click", closeChat);
document.querySelectorAll("[data-open-chat]").forEach((btn) => btn.addEventListener("click", openChat));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !panel.hidden) closeChat();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || sendBtn.disabled) return;
  input.value = "";
  sendMessage(text);
});
