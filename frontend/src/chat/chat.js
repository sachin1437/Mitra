import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./background.js";
import "./firebase.js";
import { fetchSessionKey, encryptMessage, decryptMessage } from "./crypto-utils.js";
(function(){
  "use strict";

  const API_BASE = import.meta.env.VITE_API_BASE || "https://mitra-chat-backend.onrender.com";
  const MAX_SENT = 20;   // the server only reads the last 20 turns
  fetch(API_BASE + "/health").catch(()=>{});


  const thread = document.getElementById("thread");
  const box    = document.getElementById("box");
  const mic    = document.getElementById("mic");
  const send   = document.getElementById("send");
  const glow   = document.getElementById("glow");

  let currentUid = null;
  let sessionKey = null;
  let chats = {};
  let activeId = null;
  let messages = [];
  let sessionMsgs = 0;

  // Never falls back to plaintext: if anything can't be encrypted, nothing is saved.
  async function encryptMessages(msgs){
    if (!sessionKey) throw new Error("no session key");
    const out = [];
    for (const m of msgs) out.push({ role: m.role, content: await encryptMessage(m.content, sessionKey, currentUid) });
    return out;
  }

  // base64 of nonce + tag + at least one byte. Anything else is a message saved
  // before encryption was added.
  function looksEncrypted(text){
    return typeof text === "string" && text.length >= 40 && text.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(text);
  }
  async function decryptChat(c){
    const out = [];
    for (const m of (c.messages || [])){
      if (!looksEncrypted(m.content)){ out.push({ role: m.role, content: m.content }); continue; }
      try { out.push({ role: m.role, content: await decryptMessage(m.content, sessionKey, currentUid) }); }
      catch(e){
        // Locked chats are never written back, so the original stays recoverable.
        c._locked = true;
        out.push({ role: m.role, content: "[this message couldn't be opened]" });
      }
    }
    c.messages = out;
  }

  const notice = document.getElementById("notice"), noticeText = document.getElementById("notice-text"), noticeRetry = document.getElementById("notice-retry");
  function showNotice(text, onRetry){
    noticeText.textContent = text; noticeRetry.hidden = !onRetry; noticeRetry.onclick = onRetry || null; notice.hidden = false;
  }
  function hideNotice(){ notice.hidden = true; }

  function randomId(){
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  function makeId(){ return "c_" + randomId(); }
  function makeChat(seedMessages){
    const now = new Date().toISOString();
    const c = { id: makeId(), createdAt: now, updatedAt: now, title: "", messages: seedMessages || [] };
    chats[c.id] = c;
    return c;
  }
  function titleFor(c){
    const u = c.messages.find(m => m.role === "user" && (m.content||"").trim());
    return u ? u.content.trim().slice(0, 42) : "New chat";
  }
  function relDate(iso){
    const d = new Date(iso), now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
    const y = new Date(now); y.setDate(now.getDate()-1);
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString([], {day:"numeric", month:"short"});
  }
  function mostRecentId(){
    const ids = Object.keys(chats);
    if (!ids.length) return null;
    ids.sort((a,b) => new Date(chats[b].updatedAt) - new Date(chats[a].updatedAt));
    return ids[0];
  }

  async function persist(c){
    if (!currentUid || !c || chats[c.id] !== c) return;
    if (c._incognito) return;   // never written anywhere: stays in memory only, gone on tab close/switch
    if (c._locked){ showNotice("Part of this chat couldn't be opened, so new messages here aren't being saved."); return; }
    if (!sessionKey) return;    // the "not being saved" notice is already showing
    c.updatedAt = new Date().toISOString();
    const uid = currentUid;
    let saved = false;
    try {
      const encrypted = await encryptMessages(c.messages);
      if (uid !== currentUid || chats[c.id] !== c) return;   // logged out or deleted meanwhile
      // title stays empty: it would be the first message in readable text. The
      // chat list works it out from the decrypted messages instead.
      saved = await window.__mitraSaveChat(uid, c.id, {
        id: c.id, createdAt: c.createdAt, updatedAt: c.updatedAt, title: "", messages: encrypted
      });
    } catch(e){ console.error("Mitra: couldn't encrypt, not saving", e); }
    if (saved){ if (c._saveFailed) { c._saveFailed = false; hideNotice(); } }
    else if (uid === currentUid){
      c._saveFailed = true;
      showNotice("Your latest messages haven't been saved.", () => { hideNotice(); persist(c); });
    }
  }

  let deviceId = localStorage.getItem("mitra_device");
  const isReturn = !!deviceId;
  if (!deviceId){ deviceId = randomId(); localStorage.setItem("mitra_device", deviceId); }
  const sessionId = randomId();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  function ev(type, extra){ if (window.__mitraEvent) window.__mitraEvent(Object.assign({ type, deviceId, sessionId, isReturn, tz }, extra||{})); }

  function render(){
    thread.innerHTML = "";
    for (const m of messages) bubble(m.role, m.content);
    const c = chats[activeId];
    if (c && c._busy) thread.appendChild(typingDots());
    else if (c && c._failed) failedReply(c);
    syncComposer();
    scroll();
  }
  function typingDots(){
    const el = document.createElement("div");
    el.className = "typing"; el.innerHTML = "<i></i><i></i><i></i>";
    return el;
  }
  function syncComposer(){
    const c = chats[activeId], busy = !!(c && c._busy);
    send.disabled = busy || !c;
    glow.classList.toggle("thinking", busy);
  }
  function bubble(role, text){
    const el = document.createElement("div");
    el.className = "msg " + (role === "user" ? "user" : "mitra");
    el.textContent = text;
    thread.appendChild(el);
    return el;
  }
  function scroll(){ requestAnimationFrame(() => { thread.scrollTop = thread.scrollHeight; }); }

  function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }

  function greetingLine(){
    const h = new Date().getHours();
    if (h >= 0 && h < 5) return pick([
      "Hey. It's pretty late... couldn't sleep? I'm here if you want to talk.",
      "It's that quiet 3am kind of hour. I'm awake too, in a way. What's keeping you up?",
      "Still up? Same. I'm around if you want to talk about whatever's on your mind.",
      "Late night, huh. I'm here — what's going on?",
    ]);
    if (h >= 5 && h < 12) return pick([
      "Morning 🌅 how are you actually feeling as you start the day?",
      "Hey, good morning. Before the day gets busy — how are you, really?",
      "Morning! Fresh start. How are you feeling today?",
      "New day. How's it looking from where you are?",
    ]);
    if (h >= 12 && h < 17) return pick([
      "Hey. What's been going on with you today?",
      "Hey, taking a break? What's going on with you today?",
      "Middle of the day check-in — how's everything going?",
      "How's the day treating you so far?",
    ]);
    if (h >= 17 && h < 22) return pick([
      "Evening. That quiet hour when things settle down. How was your day, really?",
      "Hey, evening. Things usually get quieter around now. What's on your mind?",
      "Evening's here. How are you holding up today?",
      "Day's winding down. How did it go, honestly?",
    ]);
    return pick([
      "Hey, you're up late too. I'm around if you feel like talking.",
      "Late night thoughts hitting? I'm around, talk to me.",
      "Hey. Everyone else's probably asleep, but I'm not. What's up?",
      "Night's gotten quiet. I'm here if you want company for a bit.",
    ]);
  }
  function returnLine(){
    return pick([
      "Hey, you're back 🌙 I was thinking about our last chat. How have you been since?",
      "You're back. I missed this — how's everything been?",
      "Hey, good to see you again. What's new since we last talked?",
      "Welcome back 🌙 how have things been?",
    ]);
  }

  function applyIncognitoTheme(){
    const isIncognito = activeId && chats[activeId] && chats[activeId]._incognito;
    document.body.classList.toggle("incognito-mode", !!isIncognito);
  }

  // Incognito chats live only in the in-memory `chats` object. If we switch
  // away from one, drop it entirely — otherwise it would just sit in memory
  // for the rest of the session, which defeats "not saved anywhere."
  function discardIncognitoIfActive(){
    const c = chats[activeId];
    if (c && c._incognito){
      if (c._abort) c._abort.abort();
      delete chats[activeId];
    }
  }

  function switchChat(newId){
    if (!chats[newId] || newId === activeId){ closeChats(); return; }
    discardIncognitoIfActive();
    activeId = newId;
    messages = chats[activeId].messages;
    supportShown = false;
    render();
    applyIncognitoTheme();
    closeChats();
  }
  function newChat(){
    discardIncognitoIfActive();
    const c = makeChat([{ role:"mitra", content: greetingLine() }]);
    activeId = c.id;
    messages = chats[activeId].messages;
    persist(c);
    supportShown = false;
    render();
    applyIncognitoTheme();
    closeChats();
    ev("new_chat");
  }
  function newIncognitoChat(){
    discardIncognitoIfActive();
    const c = makeChat([{ role:"mitra", content: greetingLine() }]);
    c._incognito = true;
    activeId = c.id;
    messages = chats[activeId].messages;
    // no persist() call — nothing to save, this chat never touches Firestore
    supportShown = false;
    render();
    applyIncognitoTheme();
    closeChats();
    ev("new_incognito_chat");
  }
  async function deleteChat(delId){
    const c = chats[delId];
    if (!c) return;
    if (c._abort) c._abort.abort();
    delete chats[delId];   // first, so a save in progress can't bring it back
    if (sessionKey && !(await window.__mitraDeleteChat(currentUid, delId))){
      chats[delId] = c;
      alert("Couldn't delete that chat. Check your connection and try again.");
      return;
    }
    const wasActive = delId === activeId;
    if (wasActive){
      const nextId = mostRecentId();
      if (nextId){
        activeId = nextId;
        messages = chats[activeId].messages;
        render();
        applyIncognitoTheme();
      } else {
        newChat();
        return;
      }
    }
    renderChatList();
  }
  function renderChatList(){
    const wrap = document.getElementById("chatlist");
    if (!wrap) return;
    wrap.innerHTML = "";
    const ids = Object.keys(chats)
      .filter((cid) => !chats[cid]._incognito)
      .sort((a,b) => new Date(chats[b].updatedAt) - new Date(chats[a].updatedAt));
    ids.forEach((cid) => {
      const c = chats[cid];
      const row = document.createElement("div");
      row.className = "chatrow" + (cid === activeId ? " active" : "");
      const main = document.createElement("button");
      main.type = "button";
      main.className = "chatrow-main";
      const t = document.createElement("span"); t.className = "chatrow-title"; t.textContent = titleFor(c);
      const d = document.createElement("span"); d.className = "chatrow-date"; d.textContent = relDate(c.updatedAt);
      main.appendChild(t); main.appendChild(d);
      main.addEventListener("click", () => switchChat(cid));
      const del = document.createElement("button");
      del.className = "chatrow-del"; del.setAttribute("aria-label", "Delete chat: " + titleFor(c));
      del.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/></svg>';
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        if (confirm("Delete this chat? This can't be undone.")) deleteChat(cid);
      });
      row.appendChild(main); row.appendChild(del);
      wrap.appendChild(row);
    });
  }

  function boot(){
    render();
    applyIncognitoTheme();
    const c = chats[activeId];
    const hasHistory = c && c.messages && c.messages.length > 1;
    if (!hasHistory){
      ev("first_open");
      return;
    }
    const lastTs = c.updatedAt ? new Date(c.updatedAt).getTime() : 0;
    const gapHrs = (Date.now() - lastTs) / 36e5;
    if (gapHrs > 3){
      const r = returnLine();
      setTimeout(() => {
        if (chats[c.id] !== c || c._busy) return;
        c.messages.push({ role:"mitra", content: r });
        persist(c);
        if (activeId === c.id) { bubble("mitra", r); scroll(); }
      }, 500);
    }
    ev("return_open");
  }

  const CRISIS = [
    "kill myself","want to die","end my life","end it all","don't want to live","dont want to live",
    "no reason to live","better off dead","suicide","suicidal","self harm","self-harm","hurt myself",
    "harm myself","cut myself","cutting myself","can't go on","cant go on","give up on life",
    "marna hai","mar jau","mar jaunga","mar jaungi","jeena nahi","jeene ka mann nahi","khatam kar",
    "zindagi khatam","apne aap ko"
  ];
  let supportShown = false;
  function maybeSupport(text){
    const t = text.toLowerCase();
    if (supportShown) return;
    if (CRISIS.some(k => t.includes(k))){
      supportShown = true;
      const card = document.createElement("div");
      card.className = "support";
      card.innerHTML = "It sounds like you're carrying something really heavy right now — and I'm really glad you said it out loud. You're not alone in this, and I'm right here with you. "
        + "If it would help to talk to someone who's trained for exactly this, <b>Tele-MANAS</b> is free, 24×7, and there's no judgement:"
        + "<a class='tele' href='tel:14416'>dial 14416</a>";
      thread.appendChild(card); scroll();
      ev("support_shown");
    }
  }

  async function postChat(c, signal){
    const body = JSON.stringify({ messages: c.messages.slice(-MAX_SENT).map((m) => ({ role: m.role, content: m.content })) });
    async function attempt(refreshToken){
      const headers = { "Content-Type":"application/json" };
      const token = window.__mitraGetIdToken ? await window.__mitraGetIdToken(refreshToken) : null;
      if (token) headers.Authorization = "Bearer " + token;
      return fetch(API_BASE + "/chat", { method:"POST", headers, body, signal });
    }
    let resp = null;
    try { resp = await attempt(false); } catch(e){ if (signal.aborted) throw e; }
    if (resp && resp.status === 401) return attempt(true);
    if (!resp || resp.status >= 500){   // the server may just be waking up
      await new Promise((r) => setTimeout(r, 3500));
      return attempt(false);
    }
    return resp;
  }

  function failedReply(c){
    const el = bubble("mitra", c._failed);
    const again = document.createElement("button");
    again.type = "button"; again.className = "retry"; again.textContent = "Try again";
    again.addEventListener("click", () => { c._failed = null; render(); requestReply(c); });
    el.appendChild(again);
  }

  // Everything here works on `c`, the chat the message belongs to. The person can
  // switch chats mid-reply, so the active chat is only checked for drawing.
  async function requestReply(c){
    const visible = () => activeId === c.id && chats[c.id] === c;
    const abort = c._abort = new AbortController();
    c._busy = true; c._failed = null;
    if (visible()){ thread.appendChild(typingDots()); syncComposer(); scroll(); }

    let acc = "", el = null;
    try {
      const resp = await postChat(c, abort.signal);
      if (resp.status === 429){
        c._failed = "That was a lot of messages at once. Give it a minute, then try again?";
      } else {
        if (!resp.ok || !resp.body) throw new Error("bad response");
        const reader = resp.body.getReader();
        const dec = new TextDecoder();
        while (true){
          const { done, value } = await reader.read();
          if (done) break;
          acc += dec.decode(value, { stream:true });
          if (!acc || !visible()) continue;
          if (!el || !el.isConnected){
            const dots = thread.querySelector(".typing");
            if (dots) dots.remove();
            el = bubble("mitra", "");
          }
          el.textContent = acc;
          scroll();
        }
        if (!acc) throw new Error("empty reply");
      }
    } catch(e){
      // Shown, but kept out of the chat: it isn't something Mitra said.
      if (!acc) c._failed = "I'm having a little trouble reaching my words right now, but I'm still here.";
    }
    c._busy = false; c._abort = null;
    if (abort.signal.aborted || chats[c.id] !== c) return;
    if (acc){ c.messages.push({ role:"mitra", content:acc }); persist(c); }
    if (visible()){
      const dots = thread.querySelector(".typing");
      if (dots) dots.remove();
      if (c._failed) failedReply(c);
      syncComposer(); scroll();
    }
  }

  function sendMessage(){
    const text = box.value.trim();
    const c = chats[activeId];
    if (!text || !c || c._busy) return;

    if (!navigator.onLine){
      maybeSupport(text);   // the helpline is a phone call, so it works offline too
      showNotice("You're offline. Your message is still in the box, send it when you're back.");
      return;
    }
    if (c._failed){ c._failed = null; render(); }

    c.messages.push({ role:"user", content:text });
    bubble("user", text);
    box.value = ""; autosize();
    persist(c); scroll();
    sessionMsgs++;
    ev("msg", { n: sessionMsgs });
    maybeSupport(text);
    requestReply(c);
  }
  addEventListener("online", () => { if (sessionKey) hideNotice(); });

  function autosize(){ box.style.height = "auto"; box.style.height = Math.min(box.scrollHeight, 130) + "px"; }
  box.addEventListener("input", autosize);
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey){ e.preventDefault(); sendMessage(); }
  });
  send.addEventListener("click", sendMessage);

  (function initVoice(){
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR){ mic.hidden = true; return; }
    mic.hidden = false;

    const IDLE_PLACEHOLDER = box.placeholder;
    let recognizing = false;
    let heardSomething = false;
    let baseText = "";
    const recog = new SR();
    recog.lang = "en-IN";
    recog.continuous = false;
    recog.interimResults = true;

    function setRecording(on){
      recognizing = on;
      mic.classList.toggle("recording", on);
      box.placeholder = on ? "listening… speak now" : IDLE_PLACEHOLDER;
    }

    mic.addEventListener("click", () => {
      if (recognizing){ recog.stop(); return; }
      baseText = box.value.trim();
      heardSomething = false;
      try { recog.start(); setRecording(true); }
      catch(e){ setRecording(false); }
    });

    recog.addEventListener("result", (e) => {
      let finalT = "", interimT = "";
      for (let i = 0; i < e.results.length; i++){
        const r = e.results[i];
        if (r.isFinal) finalT += r[0].transcript;
        else interimT += r[0].transcript;
      }
      const sep = baseText ? " " : "";
      box.value = (baseText + sep + (finalT + " " + interimT).trim()).trim();
      if (finalT.trim()) heardSomething = true;
      autosize();
    });

    recog.addEventListener("end", () => {
      setRecording(false);
      if (heardSomething && box.value.trim()){
        heardSomething = false;
        const uses = parseInt(localStorage.getItem("mitra_voice_uses") || "0", 10) + 1;
        localStorage.setItem("mitra_voice_uses", String(uses));
        ev("voice_used", { n: uses });
        sendMessage();
      }
    });

    recog.addEventListener("error", () => { heardSomething = false; setRecording(false); });
  })();

  // Closed sheets are inert, so Tab and screen readers skip them. Focus goes in on
  // open and back to where it was on close.
  let lastFocus = null;
  function toggleSheet(el, bg, open){
    const wasOpen = el.classList.contains("open");
    el.classList.toggle("open", open); bg.classList.toggle("open", open);
    el.inert = !open;
    if (open && !wasOpen){ lastFocus = document.activeElement; el.focus(); }
    if (!open && wasOpen && lastFocus && lastFocus.isConnected) lastFocus.focus();
  }

  const sheet = document.getElementById("sheet"), sheetBg = document.getElementById("sheet-bg");
  function openSheet(o){ toggleSheet(sheet, sheetBg, o); }
  document.getElementById("info").addEventListener("click", () => openSheet(true));
  document.getElementById("sheet-close").addEventListener("click", () => openSheet(false));
  sheetBg.addEventListener("click", () => openSheet(false));

  const chatsheet = document.getElementById("chatsheet"), chatsheetBg = document.getElementById("chatsheet-bg");
  function openChats(o){
    if (o) renderChatList();
    toggleSheet(chatsheet, chatsheetBg, o);
  }
  function closeChats(){ openChats(false); }
  document.getElementById("chatlist-btn").addEventListener("click", () => openChats(true));
  document.getElementById("chatsheet-close").addEventListener("click", () => openChats(false));
  chatsheetBg.addEventListener("click", () => openChats(false));
  document.getElementById("newchat-btn").addEventListener("click", newChat);
  document.getElementById("incognito-btn").addEventListener("click", newIncognitoChat);

  const authscreen  = document.getElementById("authscreen");
  const appEl       = document.getElementById("app");
  const authEmail   = document.getElementById("auth-email");
  const authPassword= document.getElementById("auth-password");
  const authForm    = document.getElementById("auth-form");
  const authSubmit  = document.getElementById("auth-submit");
  const authToggle  = document.getElementById("auth-toggle");
  const authForgot  = document.getElementById("auth-forgot");
  const authError   = document.getElementById("auth-error");
  let authMode = "login";

  function showAuthError(msg){ authError.textContent = msg; authError.hidden = false; }
  function clearAuthError(){ authError.hidden = true; authError.textContent = ""; }

  authToggle.addEventListener("click", () => {
    authMode = authMode === "login" ? "signup" : "login";
    authSubmit.textContent = authMode === "login" ? "log in" : "create account";
    authToggle.textContent = authMode === "login" ? "new here? sign up" : "already have an account? log in";
    authPassword.autocomplete = authMode === "login" ? "current-password" : "new-password";
    clearAuthError();
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAuthError();
    const email = authEmail.value.trim(), password = authPassword.value;
    if (!email || !password){ showAuthError("Enter both email and password."); return; }
    authSubmit.disabled = true;
    const fn = authMode === "login" ? window.__mitraLogIn : window.__mitraSignUp;
    const res = fn ? await fn(email, password) : { ok:false, error:"Sign-in isn't configured yet." };
    authSubmit.disabled = false;
    if (!res.ok) showAuthError(res.error);
  });

  authForgot.addEventListener("click", async () => {
    clearAuthError();
    const email = authEmail.value.trim();
    if (!email){ showAuthError("Enter your email above first, then tap this again."); return; }
    const res = window.__mitraResetPassword ? await window.__mitraResetPassword(email) : { ok:false, error:"Not configured yet." };
    showAuthError(res.ok ? "If that email has an account, a reset link is on its way." : res.error);
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    openSheet(false);
    if (window.__mitraLogOut) await window.__mitraLogOut();
  });

  document.getElementById("wipe-btn").addEventListener("click", async () => {
    if (!confirm("Delete ALL your chats forever? This can't be undone.")) return;
    // Ask the database what exists: the list here can be empty if loading failed.
    const stored = await window.__mitraLoadChats(currentUid);
    let failed = !stored;
    Object.values(chats).forEach((c) => { if (c._abort) c._abort.abort(); });
    if (stored){
      chats = {}; activeId = null;
      for (const cid of Object.keys(stored)){
        if (!(await window.__mitraDeleteChat(currentUid, cid))) failed = true;
      }
      newChat();
    }
    openSheet(false);
    if (failed) alert("Some chats couldn't be deleted. Check your connection and try again.");
    else ev("wipe_all");
  });

  addEventListener("keydown", (e) => {
    if (e.key === "Escape"){ openSheet(false); openChats(false); openFeedback(false); }
  });

  const feedbacksheet = document.getElementById("feedbacksheet"), feedbacksheetBg = document.getElementById("feedbacksheet-bg");
  const feedbackText = document.getElementById("feedback-text");
  const feedbackSend = document.getElementById("feedback-send");
  const feedbackStatus = document.getElementById("feedback-status");

  function openFeedback(o){
    toggleSheet(feedbacksheet, feedbacksheetBg, o);
    if (o){ feedbackStatus.hidden = true; feedbackText.value = ""; feedbackText.focus(); }
  }
  document.getElementById("feedback-open").addEventListener("click", () => { openSheet(false); openFeedback(true); });
  document.getElementById("feedbacksheet-close").addEventListener("click", () => openFeedback(false));
  feedbacksheetBg.addEventListener("click", () => openFeedback(false));

  feedbackSend.addEventListener("click", async () => {
    const text = feedbackText.value.trim();
    if (!text){ feedbackText.focus(); return; }
    feedbackSend.disabled = true;
    const res = window.__mitraSendFeedback ? await window.__mitraSendFeedback(currentUid, text) : { ok:false };
    feedbackSend.disabled = false;
    feedbackStatus.hidden = false;
    if (res.ok){
      feedbackStatus.textContent = "Got it — thank you 💛";
      feedbackText.value = "";
      setTimeout(() => openFeedback(false), 1400);
    } else {
      feedbackStatus.textContent = "Couldn't send that just now — try again?";
    }
  });

  let initializedFor = null;
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));

  // The free server sleeps when idle and can take most of a minute to wake.
  async function getSessionKey(uid){
    for (const wait of [0, 4000, 12000, 25000]){
      await pause(wait);
      if (initializedFor !== uid) return null;
      try {
        const idToken = await window.__mitraGetIdToken(wait > 0);
        if (idToken) return await fetchSessionKey(API_BASE, idToken);
      } catch(e){ console.warn("Mitra: session key not ready yet"); }
    }
    return null;
  }

  async function onSignedIn(user){
    authscreen.hidden = true;
    appEl.hidden = false;
    if (initializedFor === user.uid) return;
    initializedFor = user.uid;
    currentUid = user.uid;
    await openAccount(user.uid);
  }

  async function openAccount(uid){
    // Don't make someone wait to talk: open a chat now, save it once the key arrives.
    const slow = setTimeout(() => {
      if (!activeId) startChat();
      showNotice("Opening your saved chats, this can take a minute. You can start talking already.");
    }, 1200);
    const key = await getSessionKey(uid);
    const loaded = key ? await window.__mitraLoadChats(uid) : null;
    clearTimeout(slow);
    if (initializedFor !== uid) return;   // logged out while waiting

    if (!loaded){
      // Still usable, but nothing is saved: we can't encrypt, or can't see what's there.
      if (!activeId) startChat();
      showNotice("Your saved chats couldn't be opened, and this chat isn't being saved.", () => openAccount(uid));
      return;
    }

    hideNotice();
    sessionKey = key;
    for (const cid in loaded){
      const c = loaded[cid];
      c.id = cid;
      await decryptChat(c);
      if (c.title) window.__mitraClearTitle(uid, cid);   // older versions stored it unencrypted
    }
    if (initializedFor !== uid) return;

    // Keep a conversation started while we were waiting.
    const current = chats[activeId];
    const keep = current && current.messages.some((m) => m.role === "user") ? current : null;
    chats = loaded;
    if (keep){
      chats[keep.id] = keep;
      if (!keep._busy) render();
      persist(keep);
    } else {
      activeId = mostRecentId();
      if (activeId) messages = chats[activeId].messages;
      else { startChat(); persist(chats[activeId]); }
      boot();
    }
    ev("session");
  }
  function startChat(){
    const c = makeChat([{ role:"mitra", content: greetingLine() }]);
    activeId = c.id;
    messages = c.messages;
    render();
  }
  function onSignedOut(){
    Object.values(chats).forEach((c) => { if (c._abort) c._abort.abort(); });
    initializedFor = null;
    currentUid = null; sessionKey = null; chats = {}; activeId = null; messages = [];
    thread.textContent = ""; box.value = ""; hideNotice(); syncComposer();
    document.getElementById("chatlist").textContent = "";
    document.body.classList.remove("incognito-mode");
    openSheet(false); openChats(false); openFeedback(false);
    appEl.hidden = true;
    authscreen.hidden = false;
    authEmail.value = ""; authPassword.value = ""; clearAuthError();
  }

  function initAuthFlow(){
    if (window.__mitraOnAuthChange){
      window.__mitraOnAuthChange((user) => { if (user) onSignedIn(user); else onSignedOut(); });
    } else {
      showAuthError("Sign-in isn't configured yet.");
    }
  }
  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", initAuthFlow);
  } else {
    initAuthFlow();
  }

  if ("serviceWorker" in navigator){ navigator.serviceWorker.register("/sw.js").catch(()=>{}); }
})();
