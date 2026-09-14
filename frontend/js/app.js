/**
 * AgriSetu Web - Master Single Page Application Orchestrator & Jury Tour Engine
 * Strict Zero-Emoji Policy.
 */
import { Mandi3DTwin } from "./three_mandi.js";
import { MandiGISRadar } from "./leaflet_radar.js";
import { WhatsAppWidget } from "./whatsapp_widget.js";
import { IVRDialer } from "./ivr_dialer.js";
import { GateTerminal } from "./gate_terminal.js";
import { WeighbridgeConsole } from "./weighbridge_console.js";
import { FarmerPortal } from "./farmer_portal.js";
import { OfficerPortal } from "./officer_portal.js";
import { PhoneSimulator } from "./phone_simulator.js";
import { WarroomDashboard } from "./warroom_dashboard.js";
import { API } from "./api.js";

class App {
  constructor() {
    this.activeTab = "kisan";
    this.threeTwin = null;
    this.gisRadar = null;
    this.whatsapp = null;
    this.ivr = null;
    this.gate = null;
    this.weighbridge = null;
    this.farmer = null;
    this.officer = null;
    this.phone = null;
    this.warroom = null;
    this.juryTourActive = false;
    this.juryTourTimer = null;

    this.init();
  }

  init() {
    this.initModules();
    this.bindTabNavigation();
    this.initSoundChime();
    this.initLiveClock();
    this.initJuryTour();
    this.initLanguageToggle();
  }

  initLiveClock() {
    const clock = document.getElementById("liveIstClock");
    if (!clock) return;
    setInterval(() => {
      const now = new Date();
      clock.textContent = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
    }, 1000);
  }

  bindTabNavigation() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        this.switchTab(target);
      });
    });
  }

  switchTab(tabId) {
    if (tabId === "whatsapp") {
      this.switchTab("kisan");
      if (this.phone) this.phone.openApp("whatsapp");
      return;
    }
    if (tabId === "ivr") {
      this.switchTab("kisan");
      if (this.phone) this.phone.openApp("ivr");
      return;
    }

    this.activeTab = tabId;

    document.querySelectorAll(".tab-btn").forEach(b => {
      if (b.getAttribute("data-tab") === tabId) {
        b.classList.add("border-b-2", "border-emerald-600", "text-emerald-800", "font-bold");
        b.classList.remove("text-slate-600");
      } else {
        b.classList.remove("border-b-2", "border-emerald-600", "text-emerald-800", "font-bold");
        b.classList.add("text-slate-600");
      }
    });

    document.querySelectorAll(".tab-pane").forEach(pane => {
      if (pane.id === `tab-${tabId}`) {
        pane.classList.remove("hidden");
      } else {
        pane.classList.add("hidden");
      }
    });

    if (tabId === "3d") {
      setTimeout(() => {
        if (!this.threeTwin) {
          this.threeTwin = new Mandi3DTwin("threeMandiContainer");
        } else {
          this.threeTwin.handleResize();
        }
      }, 150);
    }
    if (tabId === "radar") {
      setTimeout(() => {
        if (!this.gisRadar) {
          this.gisRadar = new MandiGISRadar("leafletRadarMap");
        } else if (this.gisRadar.map) {
          this.gisRadar.map.invalidateSize();
        }
      }, 100);
    }
    if (tabId === "officer" && this.officer) {
      this.officer.loadQueue();
    }
    if (tabId === "warroom" && this.warroom) {
      this.warroom.fetchStats();
      this.warroom.loadDbtLedger();
    }
  }

  initModules() {
    this.phone = new PhoneSimulator();
    window.FarmerPhone = this.phone;

    this.farmer = new FarmerPortal();
    this.officer = new OfficerPortal();
    window.officerPortal = this.officer;

    this.gate = new GateTerminal();
    this.weighbridge = new WeighbridgeConsole();
    this.whatsapp = new WhatsAppWidget("waChatBody", "waChatInput", "btnWaSend");
    this.ivr = new IVRDialer("ivrKeyDisplay", "ivrStatusDisplay", "ivrAudioText");
    this.warroom = new WarroomDashboard();
    window.warroomDashboard = this.warroom;

    window.selectTokenForWeighment = (tokenNo) => {
      this.switchTab("weighbridge");
      const wbInput = document.getElementById("wbTokenInput");
      const gateInput = document.getElementById("gateTokenInput");
      if (wbInput) wbInput.value = tokenNo;
      if (gateInput) gateInput.value = tokenNo;
    };

    const surgeBtn = document.getElementById("btnToggleSurge");
    if (surgeBtn) {
      let isSurge = false;
      surgeBtn.addEventListener("click", () => {
        isSurge = !isSurge;
        surgeBtn.textContent = isSurge ? "Disable Surge Mode" : "Trigger Congestion Surge";
        if (this.gisRadar) this.gisRadar.triggerCongestionSurge(isSurge);
      });
    }
  }

  initLanguageToggle() {
    const btn = document.getElementById("btnLangToggle");
    if (!btn) return;
    let current = "EN";
    btn.addEventListener("click", () => {
      current = current === "EN" ? "HI" : "EN";
      btn.textContent = current === "EN" ? "हिन्दी / HI" : "English / EN";

      const badgeGov = document.getElementById("txtGovtSub");
      if (badgeGov) {
        badgeGov.textContent = current === "HI"
          ? "उपभोक्ता मामले विभाग (DoCA) • उपभोक्ता मामले, खाद्य एवं सार्वजनिक वितरण मंत्रालय"
          : "Department of Consumer Affairs (DoCA) • Ministry of Consumer Affairs, Food & Public Distribution";
      }
    });
  }

  initJuryTour() {
    const startBtn = document.getElementById("btnJuryTour");
    const stopBtn = document.getElementById("btnStopJuryTour");
    const banner = document.getElementById("juryTourBanner");
    const titleEl = document.getElementById("juryTourStepTitle");
    const descEl = document.getElementById("juryTourStepDesc");

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        this.runJuryTour(banner, titleEl, descEl);
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener("click", () => {
        this.stopJuryTour(banner);
      });
    }
  }

  runJuryTour(banner, titleEl, descEl) {
    if (this.juryTourActive) return;
    this.juryTourActive = true;
    banner.classList.remove("hidden");

    const steps = [
      {
        tab: "kisan",
        title: "Step 1: Bhulekh Cadastral Verification & 1.15x Quota Guard",
        desc: "Farmer land checked across state registries; statutory cap calculated with ICAR ceiling.",
        action: () => {
          document.getElementById("presetStandard")?.click();
        },
        duration: 7000
      },
      {
        tab: "kisan",
        title: "Step 2: Erlang-C Kendall M/M/c Slot Allocation & SMS Notification",
        desc: "Issues digital token pass with arrival window; dispatches SMS alert to virtual smartphone.",
        action: () => {
          document.getElementById("btnBookSlot")?.click();
        },
        duration: 6000
      },
      {
        tab: "gate",
        title: "Step 3: Mandi Gate & Boom Barrier Clearance",
        desc: "Token scanned; arrival tolerance validated; servo boom barrier swings open for tractor entry.",
        action: () => {
          document.getElementById("btnGateCheckIn")?.click();
        },
        duration: 7000
      },
      {
        tab: "weighbridge",
        title: "Step 4: Dual RS-232 IoT Scale & NIR Moisture Assay",
        desc: "Gross and Tare weight captured via serial stream (zero fraud); NIR probe grades FAQ Grade A.",
        action: () => {
          document.getElementById("btnProcessWeighment")?.click();
        },
        duration: 7000
      },
      {
        tab: "weighbridge",
        title: "Step 5: SHA-256 Form-J Cryptographic PDF & PFMS DBT Clearance",
        desc: "Generates official APMC Rule 24(1) digital receipt with immutable SHA-256 hash and initiates bank credit.",
        action: () => {
          const btn = document.getElementById("btnIssueJForm");
          if (btn && !btn.classList.contains("hidden")) {
            document.getElementById("btnViewFormJModal")?.click();
          }
        },
        duration: 7000
      },
      {
        tab: "warroom",
        title: "Step 6: DoCA National War Room & Pan-India DBT Audit Ledger",
        desc: "Ministry-level situational awareness across APMCs with state/district drilldown and Anti-Cartel Sentinel.",
        action: () => {
          document.getElementById("btnSimulateCartelAttack")?.click();
        },
        duration: 8000
      }
    ];

    let currentStep = 0;
    const executeStep = () => {
      if (!this.juryTourActive || currentStep >= steps.length) {
        this.stopJuryTour(banner);
        return;
      }

      const s = steps[currentStep];
      this.switchTab(s.tab);
      titleEl.textContent = s.title;
      descEl.textContent = s.desc;
      if (s.action) s.action();

      currentStep++;
      this.juryTourTimer = setTimeout(executeStep, s.duration);
    };

    executeStep();
  }

  stopJuryTour(banner) {
    this.juryTourActive = false;
    if (this.juryTourTimer) clearTimeout(this.juryTourTimer);
    banner.classList.add("hidden");
    document.getElementById("formJModal")?.classList.add("hidden");
  }

  initSoundChime() {
    const chimeBtn = document.getElementById("btnSoundChime");
    if (chimeBtn) {
      chimeBtn.addEventListener("click", () => {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const notes = [392.00, 523.25, 659.25];
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.value = freq;
            osc.type = "sine";
            gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.2);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.2 + 0.6);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + idx * 0.2);
            osc.stop(ctx.currentTime + idx * 0.2 + 0.6);
          });
        } catch (e) {
          console.log("Audio chime error", e);
        }
      });
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.agriApp = new App();
});
