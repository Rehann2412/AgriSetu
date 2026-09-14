/**
 * AgriSetu Web - 1800 Voice IVR Phone Simulator (20 Indian Languages)
 * Strict Zero-Emoji Policy.
 */
import { API } from "./api.js";

const VOICE_LANGUAGES = {
  "hi-IN": { name: "Hindi (हिन्दी)", code: "hi-IN" },
  "bn-IN": { name: "Bengali (বাংলা)", code: "bn-IN" },
  "mr-IN": { name: "Marathi (मराठी)", code: "mr-IN" },
  "te-IN": { name: "Telugu (తెలుగు)", code: "te-IN" },
  "ta-IN": { name: "Tamil (தமிழ்)", code: "ta-IN" },
  "gu-IN": { name: "Gujarati (ગુજરાતી)", code: "gu-IN" },
  "ur-IN": { name: "Urdu (اردو)", code: "ur-IN" },
  "kn-IN": { name: "Kannada (ಕನ್ನಡ)", code: "kn-IN" },
  "or-IN": { name: "Odia (ଓଡ଼ିଆ)", code: "or-IN" },
  "ml-IN": { name: "Malayalam (മലയാളം)", code: "ml-IN" },
  "pa-IN": { name: "Punjabi (ਪੰਜਾਬੀ)", code: "pa-IN" },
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

export class IVRDialer {
  constructor(displayId, statusId, audioPromptId) {
    this.display = document.getElementById(displayId);
    this.status = document.getElementById(statusId);
    this.audioPrompt = document.getElementById(audioPromptId);
    this.langSelect = document.getElementById("ivrLanguageSelect");
    this.callActive = false;
    this.currentStep = "START";
    this.callId = "CALL-" + Math.floor(Math.random() * 100000);
    this.selectedLangCode = "hi-IN";

    this.bindEvents();
    this.populateLanguageOptions();
  }

  populateLanguageOptions() {
    if (!this.langSelect) return;
    this.langSelect.innerHTML = Object.entries(VOICE_LANGUAGES).map(([code, item]) => `
      <option value="${code}" ${code === "hi-IN" ? "selected" : ""}>${item.name}</option>
    `).join("");

    this.langSelect.addEventListener("change", (e) => {
      this.selectedLangCode = e.target.value;
    });
  }

  bindEvents() {
    document.querySelectorAll(".ivr-key").forEach(btn => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-val");
        this.pressDigit(val);
      });
    });

    const callBtn = document.getElementById("btnIvrCall");
    if (callBtn) {
      callBtn.addEventListener("click", () => this.toggleCall());
    }
  }

  async toggleCall() {
    const callBtn = document.getElementById("btnIvrCall");
    if (!this.callActive) {
      this.callActive = true;
      this.currentStep = "START";
      if (callBtn) {
        callBtn.classList.replace("bg-emerald-700", "bg-red-600");
        callBtn.classList.replace("hover:bg-emerald-800", "hover:bg-red-700");
        callBtn.innerHTML = "[END CALL / DISCONNECT]";
      }
      if (this.status) this.status.textContent = "CONNECTED • 1800-180-26032 (TOLL-FREE)";

      // Trigger IVR welcome
      const res = await API.sendIVRDigits(this.callId, "9876543210", "", "START", this.selectedLangCode);
      this.handleIvrResponse(res);
    } else {
      this.callActive = false;
      if (callBtn) {
        callBtn.classList.replace("bg-red-600", "bg-emerald-700");
        callBtn.classList.replace("hover:bg-red-700", "hover:bg-emerald-800");
        callBtn.innerHTML = "[CALL 1800-180-26032 (FREE)]";
      }
      if (this.status) this.status.textContent = "CALL DISCONNECTED";
      if (this.display) this.display.textContent = "";
      if (this.audioPrompt) this.audioPrompt.textContent = "कॉल समाप्त हो गई है। पुनः कॉल करने के लिए नीचे बटन दबाएं।";
    }
  }

  async pressDigit(digit) {
    if (!this.callActive) return;
    if (this.display) this.display.textContent += digit;
    const res = await API.sendIVRDigits(this.callId, "9876543210", digit, this.currentStep, this.selectedLangCode);
    this.handleIvrResponse(res);
  }

  handleIvrResponse(res) {
    this.currentStep = res.next_step || "START";
    if (this.audioPrompt) this.audioPrompt.textContent = res.audio_text;

    // Browser Speech Synthesis in selected Indian language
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

    // If call completed and generated a real booking
    if (res.booking_data && res.booking_data.token_no) {
      const b = res.booking_data;

      // Trigger virtual smartphone SMS with chime
      if (window.FarmerPhone) {
        window.FarmerPhone.receiveSMS(
          b.sms_text || `[IVR BOOKING CONFIRMED] Token ${b.token_no} reserved for ${b.crop} at ${b.mandi_name || 'APMC'}. Time: ${b.slot_window}. - DoCA GoI`,
          "1800-AGRISETU"
        );
      }

      // Update Officer Queue search or board if open
      if (window.officerPortal) {
        window.officerPortal.handleSearch();
      }
    }
  }
}
