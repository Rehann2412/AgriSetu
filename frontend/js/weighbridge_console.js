/**
 * AgriSetu Web - Industrial Dual RS-232 Weighbridge & NIR Moisture Console
 */
import { API } from "./api.js";

export class WeighbridgeConsole {
  constructor() {
    this.tokenInput = document.getElementById("wbTokenInput");
    this.grossInput = document.getElementById("wbGrossInput");
    this.tareInput = document.getElementById("wbTareInput");
    this.moistureSlider = document.getElementById("wbMoistureSlider");
    this.moistureDisplay = document.getElementById("wbMoistureVal");
    this.gradeBadge = document.getElementById("wbGradeBadge");
    this.ledGross = document.getElementById("ledGrossDisplay");
    this.ledTare = document.getElementById("ledTareDisplay");
    this.ledNet = document.getElementById("ledNetDisplay");
    this.processBtn = document.getElementById("btnProcessWeighment");
    this.issueJFormBtn = document.getElementById("btnIssueJForm");

    this.bindEvents();
  }

  bindEvents() {
    if (this.moistureSlider) {
      this.moistureSlider.addEventListener("input", (e) => {
        const val = parseFloat(e.target.value);
        if (this.moistureDisplay) this.moistureDisplay.textContent = val.toFixed(1) + "%";
        this.updateGrade(val);
      });
    }

    if (this.processBtn) {
      this.processBtn.addEventListener("click", () => this.handleProcess());
    }

    if (this.issueJFormBtn) {
      this.issueJFormBtn.addEventListener("click", () => this.handleIssueJForm());
    }
  }

  updateGrade(pct) {
    if (!this.gradeBadge) return;
    if (pct > 14.0) {
      this.gradeBadge.className = "px-2 py-1 bg-red-100 text-red-700 font-bold rounded text-xs";
      this.gradeBadge.textContent = "REJECTED (>14%) -> SUN-DRY BUFFER";
    } else if (pct > 12.0) {
      this.gradeBadge.className = "px-2 py-1 bg-yellow-100 text-yellow-800 font-bold rounded text-xs";
      this.gradeBadge.textContent = `GRADE B (Statutory -${(pct - 12.0).toFixed(1)}% dockage)`;
    } else {
      this.gradeBadge.className = "px-2 py-1 bg-green-100 text-green-800 font-bold rounded text-xs";
      this.gradeBadge.textContent = "GRADE A FAQ (Zero deduction)";
    }
  }

  async handleProcess() {
    const token = this.tokenInput.value.trim();
    const gross = parseFloat(this.grossInput.value) || 7500.0;
    const tare = parseFloat(this.tareInput.value) || 2500.0;
    const moisture = parseFloat(this.moistureSlider ? this.moistureSlider.value : 12.0);

    if (this.ledGross) this.ledGross.textContent = gross.toFixed(2) + " kg";
    if (this.ledTare) this.ledTare.textContent = tare.toFixed(2) + " kg";
    const net = Math.max(gross - tare, 0);
    if (this.ledNet) this.ledNet.textContent = net.toFixed(2) + " kg";

    try {
      const res = await API.processWeighment({
        token_no: token,
        mandi_id: "MANDI-HR-001",
        gross_weight_kg: gross,
        tare_weight_kg: tare,
        moisture_pct: moisture
      });

      const summary = document.getElementById("wbSummaryCard");
      if (summary) {
        summary.classList.remove("hidden");
        summary.innerHTML = `
          <div class="p-4 bg-slate-50 border border-slate-300 rounded-lg text-sm">
            <b class="text-slate-900 text-base">Weighment Certified (RS-232 COM3)</b>
            <div class="grid grid-cols-2 gap-2 mt-2">
              <div>Raw Net: <b>${res?.raw_net_weight_kg ?? net.toFixed(2)} kg</b></div>
              <div>Moisture Dockage: <b class="text-amber-700">${res?.moisture_deduction_kg ?? '0.00'} kg</b></div>
              <div>Final Net: <b>${res?.final_net_weight_kg ?? net.toFixed(2)} kg (${res?.final_net_quintals ?? (net/100).toFixed(2)} Q)</b></div>
              <div>Total Payable: <b class="text-emerald-700">₹ ${res?.total_payable_inr ? Number(res.total_payable_inr).toLocaleString() : Math.round((net/100)*2275).toLocaleString()}</b></div>
            </div>
            <div class="text-[11px] font-mono text-slate-500 mt-2">Frame: ${res?.serial_frame_gross || `STX+${gross.toFixed(2)}kg+0000+CRLF`}</div>
          </div>
        `;
      }
      if (this.issueJFormBtn) this.issueJFormBtn.classList.remove("hidden");
    } catch (e) {
      alert("Weighbridge processing failed: " + e.message);
    }
  }

  async handleIssueJForm() {
    const token = this.tokenInput.value.trim();
    try {
      const res = await API.generateFormJ(token);
      alert(`Form-J issued successfully!
Serial: ${res.form_serial_no}
SHA-256: ${res.sha256_hash.substring(0, 24)}...`);
      window.open(res.pdf_url, "_blank");
    } catch (e) {
      alert("Form-J issuance failed: " + e.message);
    }
  }
}
