/**
 * AgriSetu Web - Mandi Gate Check-In & Boom Barrier Controller
 */
import { API } from "./api.js";

export class GateTerminal {
  constructor() {
    this.tokenInput = document.getElementById("gateTokenInput");
    this.mandiSelect = document.getElementById("gateMandiSelect");
    this.checkInBtn = document.getElementById("btnGateCheckIn");
    this.arm = document.querySelector(".boom-barrier-arm");
    this.statusLed = document.getElementById("gateStatusLed");
    this.resultCard = document.getElementById("gateResultCard");

    if (this.checkInBtn) {
      this.checkInBtn.addEventListener("click", () => this.handleCheckIn());
    }
  }

  async handleCheckIn() {
    const token = this.tokenInput.value.trim();
    const mandi = this.mandiSelect ? this.mandiSelect.value : "MANDI-HR-001";
    if (!token) {
      alert("Please enter or scan token number.");
      return;
    }

    try {
      const res = await API.arriveAtGate(token, mandi);
      if (res.success) {
        // Animate Boom Barrier
        if (this.arm) this.arm.classList.add("open");
        if (this.statusLed) {
          this.statusLed.classList.replace("bg-red-500", "bg-green-500");
          this.statusLed.textContent = "BARRIER OPEN • ADMITTED";
        }

        if (this.resultCard) {
          this.resultCard.classList.remove("hidden");
          this.resultCard.innerHTML = `
            <div class="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div class="flex justify-between items-center">
                <b class="text-emerald-900 text-lg">${res.token_no}</b>
                <span class="px-2 py-1 bg-emerald-200 text-emerald-800 text-xs font-bold rounded">${res.tolerance_status}</span>
              </div>
              <p class="text-sm text-emerald-700 mt-1">${res.message}</p>
              <div class="grid grid-cols-2 gap-2 mt-3 text-xs text-gray-600">
                <div>Arrival Time: <b>${res.arrival_time}</b></div>
                <div>Queue Position: <b>#${res.queue_position}</b></div>
                <div>Estimated Wait: <b>${res.estimated_wait_minutes} mins</b></div>
                <div>Boom Command: <b class="text-emerald-800">${res.boom_barrier_command}</b></div>
              </div>
            </div>
          `;
        }

        // Auto close after 5 seconds
        setTimeout(() => {
          if (this.arm) this.arm.classList.remove("open");
          if (this.statusLed) {
            this.statusLed.classList.replace("bg-green-500", "bg-red-500");
            this.statusLed.textContent = "BARRIER CLOSED";
          }
        }, 5000);
      }
    } catch (e) {
      alert("Gate check-in failed: " + e.message);
    }
  }
}
