/**
 * AgriSetu Web - Mandi Officer Console & Local Management Controller
 * Strict Zero-Emoji Policy.
 */
import { API } from "./api.js";

export class OfficerPortal {
  constructor() {
    this.currentMandiId = 2; // Default to Khanna Grain Market (ID 2) or first
    this.searchInput = document.getElementById("officerSearchInput");
    this.searchBtn = document.getElementById("btnOfficerSearch");
    this.searchResults = document.getElementById("officerSearchResults");
    this.queueList = document.getElementById("officerQueueList");
    this.staffList = document.getElementById("officerStaffList");
    this.reqList = document.getElementById("officerReqList");

    this.bindEvents();
    this.loadQueue();
    this.loadStaff();
    this.loadRequisitions();
  }

  bindEvents() {
    if (this.searchBtn) {
      this.searchBtn.addEventListener("click", () => this.handleSearch());
    }
    if (this.searchInput) {
      this.searchInput.addEventListener("keyup", (e) => {
        if (e.key === "Enter") this.handleSearch();
      });
    }

    const refreshQueueBtn = document.getElementById("btnRefreshOfficerQueue");
    if (refreshQueueBtn) {
      refreshQueueBtn.addEventListener("click", () => this.loadQueue());
    }

    const addStaffBtn = document.getElementById("btnAddStaffSubmit");
    if (addStaffBtn) {
      addStaffBtn.addEventListener("click", () => this.handleAddStaff());
    }

    const submitReqBtn = document.getElementById("btnSubmitReqSubmit");
    if (submitReqBtn) {
      submitReqBtn.addEventListener("click", () => this.handleSubmitRequisition());
    }

    const mandiSelect = document.getElementById("officerMandiSelect");
    if (mandiSelect) {
      mandiSelect.addEventListener("change", (e) => {
        this.currentMandiId = parseInt(e.target.value) || 2;
        this.loadQueue();
        this.loadStaff();
        this.loadRequisitions();
      });
    }

    const triageBtn = document.getElementById("btnPriorityTriage");
    if (triageBtn) {
      triageBtn.addEventListener("click", () => this.handlePriorityTriage());
    }
  }

  async handleSearch() {
    const q = this.searchInput ? this.searchInput.value.trim() : "";
    if (!q) {
      if (this.searchResults) this.searchResults.classList.add("hidden");
      return;
    }

    try {
      const res = await API.searchVehicles(q, this.currentMandiId);
      if (this.searchResults) {
        this.searchResults.classList.remove("hidden");
        if (res.data.length === 0) {
          this.searchResults.innerHTML = `<div class="p-3 text-xs text-slate-500 bg-slate-100 rounded">No matching token or vehicle found for "${q}".</div>`;
          return;
        }

        this.searchResults.innerHTML = res.data.map(item => `
          <div class="p-3 bg-white border border-slate-200 rounded-lg shadow-sm flex flex-wrap justify-between items-center gap-2 mb-2">
            <div>
              <span class="font-mono font-bold text-xs text-emerald-800">${item.token_no}</span>
              <span class="ml-2 font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-300">${item.vehicle_number || "NO-PLATE"}</span>
              <div class="text-xs text-slate-600 mt-1">Farmer: <b>${item.farmer_name}</b> (${item.mobile}) • Land: ${item.khasra_id}</div>
              <div class="text-[11px] text-slate-500">Crop: ${item.crop_type.toUpperCase()} • Qty: ${item.booked_quantity_quintals} Qtl • Window: ${item.slot_window}</div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs px-2 py-0.5 rounded font-bold ${item.status === 'ARRIVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${item.status}</span>
              <button onclick="window.selectTokenForWeighment('${item.token_no}')" class="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded transition shadow">
                Select for Scale
              </button>
            </div>
          </div>
        `).join("");
      }
    } catch (e) {
      console.error("Search error", e);
    }
  }

  async loadQueue() {
    if (!this.queueList) return;
    try {
      const res = await API.getMandiQueue(this.currentMandiId);

      const doneEl = document.getElementById("officerTodayDone");
      const remEl = document.getElementById("officerRemainingQueue");
      const curEl = document.getElementById("officerCurrentToken");
      const avgEl = document.getElementById("officerAvgTurnaround");

      if (doneEl) doneEl.textContent = `${res.metrics.today_done_count} Lots`;
      if (remEl) remEl.textContent = `${res.metrics.remaining_count} Vehicles`;
      if (curEl) curEl.textContent = `${res.metrics.current_position_token}`;
      if (avgEl) avgEl.textContent = `${res.metrics.avg_turnaround_mins} mins`;

      if (!res.queue || res.queue.length === 0) {
        this.queueList.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-xs text-slate-500">No vehicles queued today at this APMC mandi.</td></tr>`;
        return;
      }

      this.queueList.innerHTML = res.queue.map(q => {
        let statusBadge = "bg-slate-100 text-slate-700 border-slate-300";
        if (q.status === "COMPLETED" || q.status === "J_FORM_ISSUED") {
          statusBadge = "bg-emerald-100 text-emerald-800 border-emerald-300";
        } else if (q.status === "ARRIVED" || q.status === "GATE_PASSED") {
          statusBadge = "bg-cyan-100 text-cyan-800 border-cyan-300";
        } else if (q.status === "WEIGHING") {
          statusBadge = "bg-amber-100 text-amber-800 border-amber-300";
        }

        return `
          <tr class="border-b border-slate-200 hover:bg-slate-50 text-xs">
            <td class="py-2.5 px-3 font-mono font-bold text-slate-900">#${q.queue_position}</td>
            <td class="py-2.5 px-3 font-mono font-bold text-emerald-800">${q.token_no}</td>
            <td class="py-2.5 px-3">
              <div class="font-bold text-slate-800">${q.farmer_name}</div>
              <div class="text-[10px] text-slate-500 font-mono">${q.khasra_id} (${q.mobile})</div>
            </td>
            <td class="py-2.5 px-3 font-mono font-semibold text-slate-800">
              <span class="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200">${q.vehicle_number}</span>
              <span class="text-[10px] text-slate-500 block uppercase">${q.vehicle_type}</span>
            </td>
            <td class="py-2.5 px-3 text-slate-800 font-semibold">${q.crop_type.toUpperCase()} (${q.booked_quantity_quintals} Q)</td>
            <td class="py-2.5 px-3 font-mono text-slate-600">${q.slot_window}</td>
            <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded font-bold text-[10px] border ${statusBadge}">${q.status}</span></td>
            <td class="py-2.5 px-3 text-right">
              <div class="flex items-center justify-end gap-1.5">
                <button onclick="window.selectTokenForWeighment('${q.token_no}')" class="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[11px] font-bold transition shadow-sm">
                  Scale
                </button>
                <button onclick="window.officerPortal.handlePriorityTriage('${q.token_no}')" class="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-bold transition shadow-sm">
                  Triage #1
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join("");
    } catch (e) {
      console.error("Error loading queue", e);
    }
  }

  async loadStaff() {
    if (!this.staffList) return;
    try {
      const res = await API.getStaff(this.currentMandiId);
      if (res.data.length === 0) {
        this.staffList.innerHTML = `<tr><td colspan="5" class="text-center py-3 text-xs text-slate-500">No staff assigned yet. Click Add Employee to register.</td></tr>`;
        return;
      }

      this.staffList.innerHTML = res.data.map(s => `
        <tr class="border-b border-slate-200 hover:bg-slate-50 text-xs">
          <td class="py-2.5 px-3 font-semibold text-slate-800">${s.name}</td>
          <td class="py-2.5 px-3 font-mono text-slate-600">${s.badge_id}</td>
          <td class="py-2.5 px-3"><span class="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-medium border border-slate-200">${s.role}</span></td>
          <td class="py-2.5 px-3 text-slate-600">${s.mobile || "N/A"}</td>
          <td class="py-2.5 px-3 text-right">
            <button onclick="window.officerPortal.handleRemoveStaff(${s.id})" class="text-red-600 hover:text-red-800 font-semibold text-xs transition">
              Remove
            </button>
          </td>
        </tr>
      `).join("");
    } catch (e) {
      console.error("Error loading staff", e);
    }
  }

  async handleAddStaff() {
    const name = document.getElementById("staffNameInput")?.value.trim();
    const role = document.getElementById("staffRoleSelect")?.value;
    const badge = document.getElementById("staffBadgeInput")?.value.trim();
    const mobile = document.getElementById("staffMobileInput")?.value.trim();

    if (!name || !badge) {
      alert("Please enter Staff Name and Badge ID.");
      return;
    }

    try {
      await API.addStaff({
        mandi_id: this.currentMandiId,
        name: name,
        role: role,
        badge_id: badge,
        mobile: mobile
      });
      alert(`Staff member ${name} (${role}) assigned successfully.`);
      document.getElementById("addStaffModal")?.classList.add("hidden");
      this.loadStaff();
    } catch (e) {
      alert("Error adding staff: " + e.message);
    }
  }

  async handleRemoveStaff(staffId) {
    if (!confirm("Are you sure you want to remove this staff member from active roster?")) return;
    try {
      await API.removeStaff(staffId);
      this.loadStaff();
    } catch (e) {
      alert("Error removing staff: " + e.message);
    }
  }

  async loadRequisitions() {
    if (!this.reqList) return;
    try {
      const res = await API.getRequisitions(this.currentMandiId);
      if (res.data.length === 0) {
        this.reqList.innerHTML = `<div class="p-3 text-xs text-slate-500 bg-slate-50 rounded">No operational requisitions filed. Click Submit Requisition to send a request.</div>`;
        return;
      }

      this.reqList.innerHTML = res.data.map(r => `
        <div class="p-3 bg-white border border-slate-200 rounded-lg shadow-sm text-xs mb-2">
          <div class="flex justify-between items-start">
            <div>
              <span class="font-bold text-slate-800 text-xs">${r.subject}</span>
              <span class="ml-2 font-mono text-[10px] px-1.5 py-0.5 rounded ${r.priority === 'CRITICAL' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'} font-bold">${r.priority}</span>
            </div>
            <span class="px-2 py-0.5 rounded font-bold text-[10px] ${r.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700 border border-slate-300'}">${r.status}</span>
          </div>
          <p class="text-slate-600 mt-1 leading-relaxed">${r.description}</p>
          <div class="flex justify-between items-center text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
            <span>Category: <b>${r.category}</b> • By: ${r.submitted_by}</span>
            <span>${r.created_at}</span>
          </div>
          ${r.admin_response ? `<div class="mt-2 p-2 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded text-[11px]"><b>District Admin Response:</b> ${r.admin_response}</div>` : ''}
        </div>
      `).join("");
    } catch (e) {
      console.error("Error loading requisitions", e);
    }
  }

  async handleSubmitRequisition() {
    const category = document.getElementById("reqCategorySelect")?.value;
    const priority = document.getElementById("reqPrioritySelect")?.value;
    const subject = document.getElementById("reqSubjectInput")?.value.trim();
    const desc = document.getElementById("reqDescInput")?.value.trim();

    if (!subject || !desc) {
      alert("Please provide Requisition Subject and Description.");
      return;
    }

    try {
      await API.submitRequisition({
        mandi_id: this.currentMandiId,
        category: category,
        priority: priority,
        subject: subject,
        description: desc,
        submitted_by: document.getElementById("officerNameDisplay")?.textContent || "Mandi Secretary"
      });
      alert("Requisition successfully dispatched to District Collector and Central Admin.");
      document.getElementById("submitReqModal")?.classList.add("hidden");
      this.loadRequisitions();
    } catch (e) {
      alert("Error submitting requisition: " + e.message);
    }
  }

  async handlePriorityTriage(targetToken = null) {
    const token = targetToken || prompt("Enter Token ID to promote to Priority Position #1 for immediate perishable weighment:");
    if (!token) return;
    try {
      const res = await API.rescheduleToken(token.trim(), 1, "Perishable triage override");
      alert(res.message);
      if (window.FarmerPhone) {
        window.FarmerPhone.receiveSMS(`[PRIORITY PASS] Your Token ${token.trim()} has been elevated to Position #1 at Weighbridge Lane 01 due to perishable produce triage.`, "Mandi Yard Master");
      }
      this.loadQueue();
    } catch (e) {
      alert("Priority triage error: " + e.message);
    }
  }
}
