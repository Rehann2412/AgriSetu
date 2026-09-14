/**
 * AgriSetu Web - DoCA Central War Room Dashboard & State/District Hierarchy Controller
 * Strict Zero-Emoji Policy.
 */
import { API } from "./api.js";

export class WarroomDashboard {
  constructor() {
    this.stateSelect = document.getElementById("adminStateFilter");
    this.districtSelect = document.getElementById("adminDistrictFilter");
    this.mandiSelect = document.getElementById("adminMandiFilter");
    this.refreshBtn = document.getElementById("btnRefreshWarroom");
    this.terminal = document.getElementById("warroomTerminalLogs");
    this.dbtTableBody = document.getElementById("adminDbtTableBody");
    this.pendingReqsList = document.getElementById("adminPendingReqsList");

    this.currentState = "ALL";
    this.currentDistrict = "ALL";
    this.currentMandi = "ALL";
    this.currentStatusFilter = "ALL";

    this.init();
  }

  async init() {
    await this.populateStates();
    await this.fetchStats();
    await this.loadDbtLedger();
    await this.loadPendingRequisitions();
    this.bindEvents();
  }

  bindEvents() {
    if (this.refreshBtn) {
      this.refreshBtn.addEventListener("click", () => {
        this.fetchStats();
        this.loadDbtLedger();
        this.loadPendingRequisitions();
      });
    }

    // DBT Status Filter Buttons
    document.querySelectorAll(".dbt-status-filter").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".dbt-status-filter").forEach(b => {
          b.classList.remove("bg-slate-900", "text-white");
          b.classList.add("bg-slate-100", "text-slate-800");
        });
        btn.classList.add("bg-slate-900", "text-white");
        btn.classList.remove("bg-slate-100", "text-slate-800");
        this.currentStatusFilter = btn.getAttribute("data-dbt-filter") || "ALL";
        this.loadDbtLedger();
      });
    });

    if (this.stateSelect) {
      this.stateSelect.addEventListener("change", async (e) => {
        this.currentState = e.target.value;
        await this.populateDistricts(this.currentState);
        this.fetchStats();
        this.loadDbtLedger();
      });
    }

    if (this.districtSelect) {
      this.districtSelect.addEventListener("change", async (e) => {
        this.currentDistrict = e.target.value;
        await this.populateMandis(this.currentState, this.currentDistrict);
        this.fetchStats();
        this.loadDbtLedger();
      });
    }

    if (this.mandiSelect) {
      this.mandiSelect.addEventListener("change", (e) => {
        this.currentMandi = e.target.value;
        this.fetchStats();
        this.loadDbtLedger();
      });
    }

    const attackBtn = document.getElementById("btnSimulateCartelAttack");
    if (attackBtn) {
      attackBtn.addEventListener("click", () => this.simulateCartelAttack());
    }
  }

  async populateStates() {
    if (!this.stateSelect) return;
    try {
      const res = await API.getStates();
      const list = (res && Array.isArray(res.data)) ? res.data : [];
      this.stateSelect.innerHTML = `<option value="ALL">All India (National Overview)</option>` +
        list.map(s => `<option value="${s.state}">${s.state} (${s.mandi_count} Mandis)</option>`).join("");
    } catch (e) {
      console.error("Error loading states", e);
    }
  }

  async populateDistricts(state) {
    if (!this.districtSelect) return;
    if (state === "ALL") {
      this.districtSelect.innerHTML = `<option value="ALL">All Districts</option>`;
      if (this.mandiSelect) this.mandiSelect.innerHTML = `<option value="ALL">All Mandis</option>`;
      return;
    }

    try {
      const res = await API.getDistricts(state);
      const list = (res && Array.isArray(res.data)) ? res.data : [];
      this.districtSelect.innerHTML = `<option value="ALL">All Districts in ${state}</option>` +
        list.map(d => `<option value="${d.district}">${d.district}</option>`).join("");
      await this.populateMandis(state, "ALL");
    } catch (e) {
      console.error("Error loading districts", e);
    }
  }

  async populateMandis(state, district) {
    if (!this.mandiSelect) return;
    try {
      const res = await API.getMandis(state, district);
      const list = (res && Array.isArray(res.data)) ? res.data : [];
      this.mandiSelect.innerHTML = `<option value="ALL">All Mandis</option>` +
        list.map(m => `<option value="${m.name}">${m.name} (${m.code})</option>`).join("");
    } catch (e) {
      console.error("Error loading mandis", e);
    }
  }

  async fetchStats() {
    try {
      const res = await API.getWarroomStats();
      const elMt = document.getElementById("kpiMt");
      const elDbt = document.getElementById("kpiDbt");
      const elWait = document.getElementById("kpiWait");
      const elCartel = document.getElementById("kpiCartel");

      if (elMt) elMt.textContent = res.total_procurement_metric_tonnes.toLocaleString();
      if (elDbt) elDbt.textContent = "INR " + res.total_dbt_disbursed_cr.toFixed(2) + " Cr";
      if (elWait) elWait.textContent = res.average_mandi_turnaround_minutes + " mins";
      if (elCartel) elCartel.textContent = res.anti_cartel_anomalies_blocked;

      this.logToTerminal(`[WAR_ROOM] Polled national mandis (Jurisdiction: ${this.currentState} / ${this.currentDistrict}) • Normal operational parameters • ${res.settled_payments_count} settled UTR transactions.`, "INFO");
    } catch (e) {
      console.error(e);
    }
  }

  async loadDbtLedger() {
    if (!this.dbtTableBody) return;
    try {
      const res = await API.getDBTLedger(this.currentState, this.currentDistrict, this.currentMandi, this.currentStatusFilter);
      if (!res.data || res.data.length === 0) {
        this.dbtTableBody.innerHTML = `<tr><td colspan="8" class="py-4 text-center text-xs text-slate-500">No DBT payment records matching current jurisdictional filters.</td></tr>`;
        return;
      }

      this.dbtTableBody.innerHTML = res.data.map(t => {
        let badgeClass = "bg-amber-100 text-amber-800 border-amber-300";
        if (t.status === "BANK_CREDITED" || t.status === "VERIFIED") {
          badgeClass = "bg-emerald-100 text-emerald-800 border-emerald-300";
        } else if (t.status === "APBS_ROUTED") {
          badgeClass = "bg-blue-100 text-blue-800 border-blue-300";
        } else if (t.status === "PFMS_VALIDATED") {
          badgeClass = "bg-cyan-100 text-cyan-800 border-cyan-300";
        } else if (t.status === "FLAGGED") {
          badgeClass = "bg-red-100 text-red-800 border-red-300";
        }

        const isSettled = (t.status === "BANK_CREDITED" || t.status === "VERIFIED");

        return `
          <tr class="border-b border-slate-200 hover:bg-slate-50 text-xs">
            <td class="py-2.5 px-3 font-mono font-bold text-slate-800">${t.token_no}</td>
            <td class="py-2.5 px-3">
              <div class="font-semibold text-slate-800">${t.farmer_name}</div>
              <div class="text-[10px] text-slate-500 font-mono">${t.khasra_id}</div>
            </td>
            <td class="py-2.5 px-3 text-slate-600">${t.mandi_name} (${t.state})</td>
            <td class="py-2.5 px-3 text-slate-700">${t.crop_type.toUpperCase()} (${t.quantity_quintals} Q)</td>
            <td class="py-2.5 px-3 font-bold text-slate-900">INR ${t.amount_inr.toLocaleString()}</td>
            <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded font-bold text-[10px] border ${badgeClass}">${t.status}</span></td>
            <td class="py-2.5 px-3 font-mono text-[11px] text-slate-600">${t.utr_number}</td>
            <td class="py-2.5 px-3 text-right">
              ${isSettled
                ? `<span class="px-2 py-1 text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 rounded border border-emerald-200">[CREDITED]</span>`
                : `<button onclick="window.warroomDashboard.advanceDBTFromTable('${t.token_no}')" class="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-900 text-white font-mono font-bold text-[10px] rounded transition shadow-sm">[ADVANCE STAGE]</button>`
              }
            </td>
          </tr>
        `;
      }).join("");
    } catch (e) {
      console.error("Error loading DBT ledger", e);
    }
  }

  async advanceDBTFromTable(tokenNo) {
    try {
      const res = await API.advanceDBT(tokenNo);
      this.logToTerminal(`[DBT_PIPELINE] Token ${tokenNo} advanced to ${res.current_stage} (UTR: ${res.utr_number || 'IN_PROGRESS'})`, "INFO");
      if (window.FarmerPhone) {
        window.FarmerPhone.receiveSMS(`[PFMS SETTLEMENT] Token ${tokenNo} status updated: ${res.current_stage}. UTR: ${res.utr_number || 'Processing'}. - DoCA PFMS`, "PFMS-GOI");
      }
      this.fetchStats();
      this.loadDbtLedger();
    } catch (e) {
      alert("Error advancing DBT stage: " + e.message);
    }
  }

  async loadPendingRequisitions() {
    if (!this.pendingReqsList) return;
    try {
      const res = await API.getAllPendingRequisitions();
      if (res.data.length === 0) {
        this.pendingReqsList.innerHTML = `<div class="p-3 text-xs text-slate-500 bg-slate-50 rounded">All field mandis operating without pending critical requisitions.</div>`;
        return;
      }

      this.pendingReqsList.innerHTML = res.data.map(r => `
        <div class="p-3 bg-white border border-slate-200 rounded-lg shadow-sm text-xs mb-2 flex flex-wrap justify-between items-center gap-2">
          <div>
            <div class="flex items-center gap-2">
              <b class="text-slate-800">${r.subject}</b>
              <span class="px-1.5 py-0.5 rounded font-bold text-[10px] bg-red-100 text-red-800 font-mono">${r.priority}</span>
            </div>
            <div class="text-[11px] text-slate-600 mt-0.5">Mandi: <b>${r.mandi_name}</b> (${r.district}, ${r.state}) • Category: ${r.category}</div>
            <p class="text-[11px] text-slate-500 mt-1">${r.description}</p>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="window.warroomDashboard.respondToRequisition(${r.id}, 'APPROVED')" class="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded transition shadow">
              [Approve & Dispatch]
            </button>
          </div>
        </div>
      `).join("");
    } catch (e) {
      console.error("Error loading requisitions in admin", e);
    }
  }

  async respondToRequisition(reqId, status) {
    const note = prompt(`Enter administrative sanction note for Requisition #${reqId}:`, "Authorized by District Magistrate under Emergency Mandi Procurement Protocol.");
    if (!note) return;

    try {
      const res = await fetch(`/api/v1/officer/requisitions/${reqId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: status, admin_response: note })
      });
      const data = await res.json();
      alert(data.message);
      this.loadPendingRequisitions();
    } catch (e) {
      alert("Error approving requisition: " + e.message);
    }
  }

  async simulateCartelAttack() {
    this.logToTerminal("[ATTACK_SIM] Middleman attempting to dump 190.0 Q wheat on Ramesh Kumar Khasra (Statutory Cap: 158.1 Q)...", "WARN");
    try {
      await API.verifyKhasra("KH-HR-2026-1547", "wheat", 190.0);
    } catch (e) {
      this.logToTerminal("[SENTINEL_TRIGGERED] HTTP 403 CARTEL_BLOCKED: Exceeded 1.15x statutory quota cap. Lot quarantined to DoCA vigilance ledger.", "ALERT");
      await this.fetchStats();
    }
  }

  logToTerminal(msg, type = "INFO") {
    if (!this.terminal) return;
    const line = document.createElement("div");
    const now = new Date().toLocaleTimeString();
    let color = "text-emerald-400";
    if (type === "WARN") color = "text-yellow-400";
    if (type === "ALERT") color = "text-red-400";

    line.className = `font-mono text-xs ${color} py-0.5`;
    line.textContent = `[${now}] ${msg}`;
    this.terminal.prepend(line);
  }
}
