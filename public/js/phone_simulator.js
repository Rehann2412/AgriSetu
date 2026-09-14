/**
 * AgriSetu Web - Unified Smartphone Simulator
 * Integrates SMS Inbox, WhatsApp Annadata Bot (with recommended commands),
 * and 1800 Voice Calling (20 Indian Languages) into a single realistic smartphone frame.
 * Strict Zero-Emoji Policy.
 */
import { API } from "./api.js";

const VOICE_LANGUAGES = {
  "hi-IN": { name: "Hindi (हिन्दी)", code: "hi-IN" },
  "pa-IN": { name: "Punjabi (ਪੰਜਾਬੀ)", code: "pa-IN" },
  "mr-IN": { name: "Marathi (मराठी)", code: "mr-IN" },
  "te-IN": { name: "Telugu (తెలుగు)", code: "te-IN" },
  "ta-IN": { name: "Tamil (தமிழ்)", code: "ta-IN" },
  "gu-IN": { name: "Gujarati (ગુજરાતી)", code: "gu-IN" },
  "bn-IN": { name: "Bengali (বাংলা)", code: "bn-IN" },
  "kn-IN": { name: "Kannada (ಕನ್ನಡ)", code: "kn-IN" },
  "ur-IN": { name: "Urdu (اردو)", code: "ur-IN" },
  "or-IN": { name: "Odia (ଓଡ଼ିଆ)", code: "or-IN" },
  "ml-IN": { name: "Malayalam (മലയാളം)", code: "ml-IN" },
  "as-IN": { name: "Assamese (অসমীয়া)", code: "as-IN" },
  "bho-IN": { name: "Bhojpuri (भोजपुरी)", code: "hi-IN" },
  "mai-IN": { name: "Maithili (मैथिली)", code: "hi-IN" },
  "sat-IN": { name: "Santali (संथाली)", code: "hi-IN" },
  "ks-IN": { name: "Kashmiri (کأشُر)", code: "ur-IN" },
  "ne-NP": { name: "Nepali (नेपाली)", code: "ne-NP" },
  "sd-IN": { name: "Sindhi (سنڌي)", code: "hi-IN" },
  "doi-IN": { name: "Dogri (डोगरी)", code: "hi-IN" },
  "kok-IN": { name: "Konkani (कोंकणी)", code: "mr-IN" }
};

export class PhoneSimulator {
  constructor() {
    this.activeApp = "whatsapp";
    this.smsMessages = [];
    this.smsUnreadCount = 0;
    this.waMessages = [];
    this.callActive = false;
    this.currentIvrStep = "START";
    this.callId = "CALL-" + Math.floor(Math.random() * 100000);
    this.selectedLangCode = "hi-IN";
    this.farmerMobile = "9876543210";

    this.initElements();
    this.initClock();
    this.initVoiceLanguages();
    this.bindAppSwitching();
    this.bindWhatsApp();
    this.bindIVR();
    this.seedDefaults();
  }

  initElements() {
    this.phoneFrame = document.getElementById("virtualPhoneFrame");
    this.clockEl = document.getElementById("phoneLiveClock");

    this.paneSms = document.getElementById("phonePaneSms");
    this.paneWa = document.getElementById("phonePaneWa");
    this.paneCall = document.getElementById("phonePaneCall");

    this.tabSms = document.getElementById("phoneTabSms");
    this.tabWa = document.getElementById("phoneTabWa");
    this.tabCall = document.getElementById("phoneTabCall");

    this.smsInbox = document.getElementById("phoneSmsInbox");
    this.smsBadge = document.getElementById("phoneSmsBadge");

    this.waChatBody = document.getElementById("phoneWaChatBody");
    this.waInput = document.getElementById("phoneWaInput");
    this.waSendBtn = document.getElementById("phoneBtnWaSend");

    this.ivrLangSelect = document.getElementById("phoneIvrLangSelect");
    this.ivrStatus = document.getElementById("phoneIvrStatus");
    this.ivrKeyDisplay = document.getElementById("phoneIvrKeyDisplay");
    this.ivrTranscript = document.getElementById("phoneIvrTranscript");
    this.btnToggleCall = document.getElementById("phoneBtnToggleCall");
  }

  initClock() {
    const update = () => {
      const now = new Date();
      if (this.clockEl) {
        this.clockEl.textContent = now.toLocaleTimeString("en-IN", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Kolkata"
        });
      }
    };
    setInterval(update, 1000);
    update();
  }

  initVoiceLanguages() {
    if (!this.ivrLangSelect) return;
    this.ivrLangSelect.innerHTML = Object.entries(VOICE_LANGUAGES).map(([code, item]) => `
      <option value="${code}" ${code === "hi-IN" ? "selected" : ""}>${item.name}</option>
    `).join("");

    this.ivrLangSelect.addEventListener("change", (e) => {
      this.selectedLangCode = e.target.value;
    });
  }

  bindAppSwitching() {
    if (this.tabSms) {
      this.tabSms.addEventListener("click", () => this.openApp("sms"));
    }
    if (this.tabWa) {
      this.tabWa.addEventListener("click", () => this.openApp("whatsapp"));
    }
    if (this.tabCall) {
      this.tabCall.addEventListener("click", () => this.openApp("ivr"));
    }
  }

  openApp(appName) {
    this.activeApp = appName;

    if (this.paneSms) this.paneSms.classList.toggle("hidden", appName !== "sms");
    if (this.paneWa) this.paneWa.classList.toggle("hidden", appName !== "whatsapp");
    if (this.paneCall) this.paneCall.classList.toggle("hidden", appName !== "ivr");

    const highlightTab = (tab, active) => {
      if (!tab) return;
      if (active) {
        tab.classList.add("bg-slate-700", "text-white");
        tab.classList.remove("text-slate-400");
      } else {
        tab.classList.remove("bg-slate-700", "text-white");
        tab.classList.add("text-slate-400");
      }
    };

    highlightTab(this.tabWa, appName === "whatsapp");
    highlightTab(this.tabCall, appName === "ivr");
    highlightTab(this.tabSms, appName === "sms");

    if (appName === "sms") {
      this.smsUnreadCount = 0;
      if (this.smsBadge) this.smsBadge.classList.add("hidden");
    }
  }

  playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(784, ctx.currentTime);
      osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {}
  }

  receiveSMS(text, sender = "GOI-AGRISETU", triggerChime = true) {
    if (triggerChime) this.playChime();

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    this.smsMessages.unshift({
      id: "SMS-" + Math.floor(Math.random() * 100000),
      sender: sender,
      text: text,
      time: timeStr
    });

    if (this.activeApp !== "sms") {
      this.smsUnreadCount++;
      if (this.smsBadge) {
        this.smsBadge.textContent = this.smsUnreadCount;
        this.smsBadge.classList.remove("hidden");
      }
    }

    this.renderSMS();

    if (this.phoneFrame) {
      this.phoneFrame.classList.add("ring-4", "ring-emerald-400");
      setTimeout(() => this.phoneFrame.classList.remove("ring-4", "ring-emerald-400"), 1200);
    }
  }

  renderSMS() {
    if (!this.smsInbox) return;
    this.smsInbox.innerHTML = this.smsMessages.map(m => `
      <div class="p-3 bg-white rounded-xl shadow-sm border border-slate-200 text-xs mb-2 transition hover:border-emerald-300">
        <div class="flex justify-between items-center mb-1">
          <span class="font-bold text-slate-800 text-[11px] uppercase tracking-wider">${m.sender}</span>
          <span class="text-[10px] text-slate-400 font-mono">${m.time}</span>
        </div>
        <p class="text-slate-700 leading-relaxed text-[11px] whitespace-pre-wrap">${m.text}</p>
      </div>
    `).join("");
  }

  bindWhatsApp() {
    if (this.waSendBtn && this.waInput) {
      this.waSendBtn.addEventListener("click", () => this.handleWaSend());
      this.waInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.handleWaSend();
      });
    }

    document.querySelectorAll(".phone-wa-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const cmd = chip.getAttribute("data-cmd") || chip.textContent.trim();
        this.sendWhatsAppMessage(cmd);
      });
    });
  }

  async handleWaSend() {
    const text = this.waInput ? this.waInput.value.trim() : "";
    if (!text) return;
    this.waInput.value = "";
    await this.sendWhatsAppMessage(text);
  }

  async sendWhatsAppMessage(text) {
    this.appendWaMessage("user", text);

    const typingIndicator = document.createElement("div");
    typingIndicator.id = "phoneWaTyping";
    typingIndicator.className = "flex justify-start mb-2";
    typingIndicator.innerHTML = `<span class="text-[10px] font-mono text-emerald-400 animate-pulse">[Annadata Bot is typing...]</span>`;
    if (this.waChatBody) {
      this.waChatBody.appendChild(typingIndicator);
      this.waChatBody.scrollTop = this.waChatBody.scrollHeight;
    }

    try {
      const res = await API.sendWhatsAppMessage(this.farmerMobile, text);
      const reply = res.response ? res.response.reply : "अनुरोध प्राप्त हुआ।";
      setTimeout(() => {
        const el = document.getElementById("phoneWaTyping");
        if (el) el.remove();
        this.appendWaMessage("bot", reply);
      }, 600);
    } catch (e) {
      const el = document.getElementById("phoneWaTyping");
      if (el) el.remove();
      this.appendWaMessage("bot", "सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।");
    }
  }

  appendWaMessage(sender, text) {
    if (!this.waChatBody) return;
    const msgDiv = document.createElement("div");
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (sender === "user") {
      msgDiv.className = "flex justify-end mb-2";
      msgDiv.innerHTML = `
        <div class="bg-[#005c4b] text-white rounded-2xl rounded-tr-none px-3 py-2 max-w-[85%] shadow-sm text-xs border border-emerald-600/30">
          <p class="whitespace-pre-line leading-relaxed">${text}</p>
          <div class="text-[9px] text-right text-emerald-200 mt-1 font-mono">${now} [SENT]</div>
        </div>
      `;
    } else {
      msgDiv.className = "flex justify-start mb-2";
      msgDiv.innerHTML = `
        <div class="bg-slate-800 text-slate-100 rounded-2xl rounded-tl-none px-3 py-2 max-w-[85%] shadow-sm text-xs border border-slate-700">
          <p class="whitespace-pre-line leading-relaxed">${text.replace(/\*(.*?)\*/g, '<b>$1</b>')}</p>
          <div class="text-[9px] text-right text-slate-400 mt-1 font-mono">${now}</div>
        </div>
      `;
    }

    this.waChatBody.appendChild(msgDiv);
    this.waChatBody.scrollTop = this.waChatBody.scrollHeight;
  }

  bindIVR() {
    document.querySelectorAll(".phone-ivr-key").forEach(btn => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-val");
        this.pressIvrDigit(val);
      });
    });

    if (this.btnToggleCall) {
      this.btnToggleCall.addEventListener("click", () => this.toggleCall());
    }
  }

  async toggleCall() {
    if (!this.callActive) {
      this.callActive = true;
      this.currentIvrStep = "START";
      if (this.btnToggleCall) {
        this.btnToggleCall.classList.replace("bg-emerald-700", "bg-red-600");
        this.btnToggleCall.classList.replace("hover:bg-emerald-800", "hover:bg-red-700");
        this.btnToggleCall.innerHTML = "[END CALL / DISCONNECT]";
      }
      if (this.ivrStatus) this.ivrStatus.textContent = "CONNECTED (TOLL-FREE)";
      if (this.ivrKeyDisplay) this.ivrKeyDisplay.textContent = "";

      const res = await API.sendIVRDigits(this.callId, this.farmerMobile, "", "START", this.selectedLangCode);
      this.handleIvrResponse(res);
    } else {
      this.callActive = false;
      if (this.btnToggleCall) {
        this.btnToggleCall.classList.replace("bg-red-600", "bg-emerald-700");
        this.btnToggleCall.classList.replace("hover:bg-red-700", "hover:bg-emerald-800");
        this.btnToggleCall.innerHTML = "[CALL 1800-180-26032 (FREE)]";
      }
      if (this.ivrStatus) this.ivrStatus.textContent = "DISCONNECTED";
      if (this.ivrKeyDisplay) this.ivrKeyDisplay.textContent = "";
      if (this.ivrTranscript) this.ivrTranscript.textContent = "कॉल समाप्त हो गई है। पुनः कॉल करने के लिए नीचे बटन दबाएं।";
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    }
  }

  async pressIvrDigit(digit) {
    if (!this.callActive) return;
    if (this.ivrKeyDisplay) this.ivrKeyDisplay.textContent += digit;
    const res = await API.sendIVRDigits(this.callId, this.farmerMobile, digit, this.currentIvrStep, this.selectedLangCode);
    this.handleIvrResponse(res);
  }

  handleIvrResponse(res) {
    this.currentIvrStep = res.next_step || "START";
    if (this.ivrTranscript) this.ivrTranscript.textContent = res.audio_text;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(res.audio_text);
      const targetLang = this.selectedLangCode || "hi-IN";
      utterance.lang = targetLang;
      utterance.rate = 0.90;

      const voices = window.speechSynthesis.getVoices();
      const match = voices.find(v => v.lang === targetLang || v.lang.replace('_', '-').startsWith(targetLang.split('-')[0]));
      if (match) utterance.voice = match;

      window.speechSynthesis.speak(utterance);
    }

    if (res.booking_data && res.booking_data.token_no) {
      const b = res.booking_data;
      this.receiveSMS(
        b.sms_text || `[IVR BOOKING CONFIRMED] Token ${b.token_no} reserved for ${b.crop}. Slot: ${b.slot_window}. - DoCA GoI`,
        "1800-AGRISETU"
      );
      if (window.officerPortal) window.officerPortal.loadQueue();
    }
  }

  seedDefaults() {
    this.receiveSMS(
      "[AGRISETU WELCOME] Welcome to National Digital Mandi Grid. Dial Toll-Free 1800-180-26032 or use WhatsApp Annadata to reserve APMC slots.",
      "GOI-AGRISETU",
      false
    );

    this.appendWaMessage(
      "bot",
      "नमस्ते किसान भाई! AgriSetu Annadata WhatsApp सेवा में आपका स्वागत है।\n\nनीचे दिए गए quick buttons दबाएं या टाइप करें:\n• /book wheat 25 - स्लॉट बुक करें\n• /status - टोकन स्थिति देखें\n• /jform - डिजिटल जे-फॉर्म निकालें\n• /dbt - बैंक भुगतान स्थिति जांचें"
    );
  }
}
