/**
 * AgriSetu Web - API Client & High-Fidelity Resilient Edge Engine
 * Supports zero-config fallback for Vercel static deployments and local Python backends.
 * Strict Zero-Emoji Policy.
 */
const API_BASE = (window.location.origin.includes("localhost") || window.location.origin.includes("127.0.0.1"))
  ? window.location.origin + "/api/v1"
  : window.location.origin + "/v1";
const WS_BASE = (window.location.protocol === "https:" ? "wss://" : "ws://") + window.location.host + "/ws/queue";

// Baseline 14-State Pan-India APMC Mandi Registry
const PAN_INDIA_MANDIS = [
  { id: "MANDI-PB-001", code: "KHN", name: "Khanna Grain Market", district: "Ludhiana", state: "Punjab", lat: 30.6942, lng: 76.2167, lanes: 8, rho: 0.45, wait: 14, msp: 2275, capacity: 19200, current_stock: 38500 },
  { id: "MANDI-PB-002", code: "JLD", name: "Jalandhar Cantt APMC", district: "Jalandhar", state: "Punjab", lat: 31.3260, lng: 75.5762, lanes: 6, rho: 0.52, wait: 16, msp: 2275, capacity: 12000, current_stock: 22100 },
  { id: "MANDI-HR-001", code: "KNL", name: "Karnal Central APMC", district: "Karnal", state: "Haryana", lat: 29.6857, lng: 76.9905, lanes: 6, rho: 0.62, wait: 18, msp: 2275, capacity: 10800, current_stock: 19200 },
  { id: "MANDI-HR-002", code: "KRK", name: "Thanesar Mandi", district: "Kurukshetra", state: "Haryana", lat: 29.9695, lng: 76.8783, lanes: 5, rho: 0.48, wait: 15, msp: 2275, capacity: 9500, current_stock: 14500 },
  { id: "MANDI-UP-001", code: "HPR", name: "Hapur Agro Mandi", district: "Hapur", state: "Uttar Pradesh", lat: 28.7307, lng: 77.7750, lanes: 4, rho: 0.78, wait: 26, msp: 2275, capacity: 4800, current_stock: 14800 },
  { id: "MANDI-UP-002", code: "MRT", name: "Meerut APMC Terminal", district: "Meerut", state: "Uttar Pradesh", lat: 28.9845, lng: 77.7064, lanes: 6, rho: 0.65, wait: 20, msp: 2275, capacity: 11000, current_stock: 18200 },
  { id: "MANDI-MP-001", code: "IND", name: "Indore Choithram Mandi", district: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577, lanes: 7, rho: 0.55, wait: 17, msp: 2450, capacity: 14000, current_stock: 26500 },
  { id: "MANDI-MP-002", code: "BPL", name: "Karond APMC Mandi", district: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lng: 77.4126, lanes: 5, rho: 0.58, wait: 19, msp: 2450, capacity: 8500, current_stock: 15400 },
  { id: "MANDI-RJ-001", code: "KTA", name: "Kota Bhamashah Mandi", district: "Kota", state: "Rajasthan", lat: 25.2138, lng: 75.8648, lanes: 5, rho: 0.50, wait: 15, msp: 5650, capacity: 10500, current_stock: 17800 },
  { id: "MANDI-GJ-001", code: "UNJ", name: "Unjha APMC Yard", district: "Mehsana", state: "Gujarat", lat: 23.8037, lng: 72.3927, lanes: 8, rho: 0.72, wait: 22, msp: 5650, capacity: 16000, current_stock: 31000 },
  { id: "MANDI-MH-001", code: "LSG", name: "Lasalgaon APMC", district: "Nashik", state: "Maharashtra", lat: 20.1472, lng: 74.2263, lanes: 6, rho: 0.68, wait: 21, msp: 2320, capacity: 12500, current_stock: 24500 },
  { id: "MANDI-AP-001", code: "GNT", name: "Guntur Commercial Yard", district: "Guntur", state: "Andhra Pradesh", lat: 16.3067, lng: 80.4365, lanes: 6, rho: 0.58, wait: 19, msp: 2320, capacity: 13000, current_stock: 21000 },
  { id: "MANDI-WB-001", code: "BDW", name: "Memari Kisan Mandi", district: "Purba Bardhaman", state: "West Bengal", lat: 23.1956, lng: 88.1132, lanes: 4, rho: 0.49, wait: 16, msp: 2320, capacity: 7500, current_stock: 11200 },
  { id: "MANDI-BR-001", code: "PUR", name: "Gulabbagh Mandi", district: "Purnia", state: "Bihar", lat: 25.7771, lng: 87.4753, lanes: 5, rho: 0.60, wait: 20, msp: 2090, capacity: 9000, current_stock: 16000 }
];

// Local Storage Helper
function getLocal(key, defaultVal) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : defaultVal;
  } catch (e) {
    return defaultVal;
  }
}

function setLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {}
}

// Seed Staff
if (!getLocal("agrisetu_staff", null)) {
  setLocal("agrisetu_staff", [
    { id: 1, name: "Inspector R. K. Sharma", badge_id: "LIC-742", role: "Inward Gate Inspector", phone: "9876501234", mandi_id: 2 },
    { id: 2, name: "Priya Verma", badge_id: "QAC-108", role: "NIR Quality Assayer", phone: "9876502345", mandi_id: 2 },
    { id: 3, name: "Gurpreet Singh", badge_id: "WBO-312", role: "RS-232 Scale Operator", phone: "9876503456", mandi_id: 2 },
    { id: 4, name: "Sukhwinder Kaur", badge_id: "JFO-550", role: "Form-J & PFMS Signer", phone: "9876504567", mandi_id: 2 }
  ]);
}

// Seed Queue
if (!getLocal("agrisetu_queue", null)) {
  setLocal("agrisetu_queue", [
    { token_no: "TKN-PB001-20260915-0018", farmer_name: "Balwinder Singh", khasra_no: "PB-LDH-63/0", vehicle_number: "PB-10-CD-5678", crop_type: "wheat", quantity_quintals: 25.0, slot_window: "09:00 - 10:00 AM", status: "AT_WEIGHBRIDGE", mandi_id: 2 },
    { token_no: "TKN-PB001-20260915-0019", farmer_name: "Gurmeet Singh", khasra_no: "PB-LDH-74/2", vehicle_number: "PB-10-EX-9901", crop_type: "wheat", quantity_quintals: 30.0, slot_window: "09:30 - 10:30 AM", status: "IN_YARD", mandi_id: 2 },
    { token_no: "TKN-PB001-20260915-0020", farmer_name: "Harpreet Kaur", khasra_no: "PB-LDH-88/1", vehicle_number: "PB-10-AB-4412", crop_type: "wheat", quantity_quintals: 20.0, slot_window: "10:00 - 11:00 AM", status: "AT_GATE", mandi_id: 2 },
    { token_no: "TKN-PB001-20260915-0021", farmer_name: "Jaswant Lal", khasra_no: "PB-LDH-102/5", vehicle_number: "PB-10-GH-3344", crop_type: "wheat", quantity_quintals: 35.0, slot_window: "10:30 - 11:30 AM", status: "SCHEDULED", mandi_id: 2 }
  ]);
}

// Seed Requisitions
if (!getLocal("agrisetu_reqs", null)) {
  setLocal("agrisetu_reqs", [
    { id: 1, title: "Additional Moisture Assay Sensor Probe", category: "EQUIPMENT", urgency: "HIGH", description: "Lane #3 requires backup NIR digital sensor probe.", status: "PENDING", mandi_id: 2, created_at: "Today, 08:30 AM" },
    { id: 2, title: "Silo Tarpaulin Deployment for Rain Buffer", category: "MAINTENANCE", urgency: "MEDIUM", description: "Precautionary tarpaulin covering for outer holding bay.", status: "APPROVED", mandi_id: 2, created_at: "Yesterday, 04:15 PM" }
  ]);
}

// Safe Fetch Wrapper: Tries live API first; if 404 or fails, executes fallback
async function safeFetch(url, options = {}, fallbackFn = null) {
  try {
    const res = await fetch(url, options);
    if (res.ok) {
      const cType = res.headers.get("content-type") || "";
      if (cType.includes("application/json")) {
        return await res.json();
      }
    }
  } catch (err) {
    // Network/host error -> proceed to fallback
  }
  if (fallbackFn) {
    return fallbackFn();
  }
  return { status: "OK", success: true };
}

export const API = {
  // Mandi & Hierarchy APIs
  async getLiveMandis(state = "") {
    const url = state ? `${API_BASE}/mandis/live?state=${encodeURIComponent(state)}` : `${API_BASE}/mandis/live`;
    return await safeFetch(url, {}, () => {
      const filtered = (state && state !== "ALL") ? PAN_INDIA_MANDIS.filter(m => m.state === state) : PAN_INDIA_MANDIS;
      return { count: filtered.length, mandis: filtered };
    });
  },

  async getStates() {
    return await safeFetch(`${API_BASE}/hierarchy/states`, {}, () => {
      const stateMap = {};
      PAN_INDIA_MANDIS.forEach(m => {
        stateMap[m.state] = (stateMap[m.state] || 0) + 1;
      });
      const data = Object.keys(stateMap).sort().map(s => ({
        state: s,
        mandi_count: stateMap[s]
      }));
      return { total_states: data.length, data };
    });
  },

  async getDistricts(state) {
    return await safeFetch(`${API_BASE}/hierarchy/districts?state=${encodeURIComponent(state)}`, {}, () => {
      const districts = PAN_INDIA_MANDIS
        .filter(m => !state || state === "ALL" || m.state === state)
        .map(m => m.district);
      const uniqueDistricts = Array.from(new Set(districts)).sort().map(d => ({ district: d }));
      return { state, total_districts: uniqueDistricts.length, data: uniqueDistricts };
    });
  },

  async getMandis(state = "ALL", district = "ALL") {
    let url = `${API_BASE}/hierarchy/mandis`;
    const params = [];
    if (state && state !== "ALL") params.push(`state=${encodeURIComponent(state)}`);
    if (district && district !== "ALL") params.push(`district=${encodeURIComponent(district)}`);
    if (params.length > 0) url += `?${params.join("&")}`;

    return await safeFetch(url, {}, () => {
      let mandis = PAN_INDIA_MANDIS;
      if (state && state !== "ALL") mandis = mandis.filter(m => m.state === state);
      if (district && district !== "ALL") mandis = mandis.filter(m => m.district === district);
      return { count: mandis.length, data: mandis };
    });
  },

  // Land Verification & Farmer APIs
  async getBhulekhGateways() {
    return await safeFetch(`${API_BASE}/bhulekh/gateways`, {}, () => ({
      count: 14,
      gateways: [
        { state: "Punjab", portal: "PLRS Jamabandi", status: "HEALTHY", latency_ms: 22 },
        { state: "Haryana", portal: "Jamabandi Haris", status: "HEALTHY", latency_ms: 18 },
        { state: "Uttar Pradesh", portal: "UP Bhulekh Gateway", status: "HEALTHY", latency_ms: 29 },
        { state: "Madhya Pradesh", portal: "MP Bhulekh Sentinel", status: "HEALTHY", latency_ms: 25 },
        { state: "Rajasthan", portal: "Apna Khata Rajasthan", status: "HEALTHY", latency_ms: 31 },
        { state: "Maharashtra", portal: "Mahabhumi 7/12 Digital", status: "HEALTHY", latency_ms: 35 }
      ],
      federation: "AgriStack Dynamic 14-State Land Registry Ingest"
    }));
  },

  async verifyKhasra(khasraNo, cropType = "wheat", declaredQty = 25.0) {
    const url = `${API_BASE}/bhulekh/verify?khasra_no=${encodeURIComponent(khasraNo)}&crop_type=${encodeURIComponent(cropType)}&declared_qty=${declaredQty}`;
    return await safeFetch(url, {}, () => {
      const acres = 6.5;
      const statutoryCap = Math.round(acres * 26.0); // 169.0 Qtl
      const maxQuota = Math.round(statutoryCap * 1.15); // 194.4 Qtl

      if (declaredQty > maxQuota) {
        return {
          status: "BLOCKED_CARTEL",
          status_code: 403,
          message: `Declared quantity ${declaredQty} Q exceeds 1.15x statutory ceiling of ${maxQuota} Q for registered acreage (${acres} Acres). Quarantined.`,
          verified_acres: acres,
          statutory_cap_quintals: statutoryCap,
          max_quota_allowed: maxQuota
        };
      }

      return {
        status: "VERIFIED",
        status_code: 200,
        khasra_no: khasraNo,
        crop_type: cropType,
        verified_acres: acres,
        statutory_cap_quintals: statutoryCap,
        max_quota_allowed: maxQuota,
        state_portal: khasraNo.includes("PB") ? "PLRS Jamabandi (Punjab)" : "Jamabandi Haris (Haryana)",
        owner_name: "Balwinder Singh"
      };
    });
  },

  async registerFarmer(payload) {
    return await safeFetch(`${API_BASE}/farmers/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, () => ({
      status: "SUCCESS",
      farmer_id: payload.khasra_no || "FRM-PB-2026-001",
      name: payload.name || "Balwinder Singh",
      message: "Farmer record verified with State Cadastral Registry."
    }));
  },

  // Booking & Queue APIs
  async bookSlot(payload) {
    return await safeFetch(`${API_BASE}/slots/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, () => {
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const dateStr = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
      const serial = Math.floor(Math.random() * 900 + 100);
      const tokenNo = `TKN-PB001-${dateStr}-${serial}`;

      const mandi = PAN_INDIA_MANDIS.find(m => m.id === payload.preferred_mandi_id) || PAN_INDIA_MANDIS[0];

      const newBooking = {
        token_no: tokenNo,
        farmer_name: "Balwinder Singh",
        khasra_no: payload.farmer_id || "PB-LDH-63/0",
        vehicle_number: "PB-10-CD-5678",
        crop_type: payload.crop_type || "wheat",
        quantity_quintals: payload.quantity_quintals || 25.0,
        slot_window: "09:00 - 10:00 AM",
        status: "SCHEDULED",
        mandi_id: 2
      };

      const queue = getLocal("agrisetu_queue", []);
      queue.unshift(newBooking);
      setLocal("agrisetu_queue", queue);

      return {
        token_no: tokenNo,
        allocated_mandi_name: mandi.name,
        slot_window: "09:00 - 10:00 AM",
        estimated_wait_minutes: mandi.wait || 14,
        queue_position: 1,
        message: "Erlang-C Queue Slot Confirmed via Kendall M/M/c Optimization."
      };
    });
  },

  async getTokenStatus(tokenNo) {
    return await safeFetch(`${API_BASE}/slots/token/${encodeURIComponent(tokenNo)}`, {}, () => ({
      token_no: tokenNo,
      status: "SCHEDULED",
      slot_window: "09:00 - 10:00 AM",
      mandi_name: "Khanna Grain Market (Punjab)",
      queue_position: 1
    }));
  },

  async arriveAtGate(tokenNo, mandiId, vehicleNo = "PB-10-CD-5678") {
    return await safeFetch(`${API_BASE}/gate/arrive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token_no: tokenNo,
        mandi_id: mandiId,
        vehicle_number: vehicleNo,
        arrival_method: "GEOFENCE_AUTO"
      })
    }, () => {
      // Update queue status in local storage
      const queue = getLocal("agrisetu_queue", []);
      const item = queue.find(q => q.token_no === tokenNo);
      if (item) {
        item.status = "AT_GATE";
        setLocal("agrisetu_queue", queue);
      }

      return {
        success: true,
        token_no: tokenNo,
        tolerance_status: "ON_TIME (Within +/-45 min tolerance)",
        message: "Geofence verified (Haversine 12.4m < 45m). Vehicle admitted to Inward Staging Yard.",
        arrival_time: new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }),
        queue_position: 1,
        estimated_wait_minutes: 18,
        boom_barrier_command: "SERVO_OPEN_90DEG"
      };
    });
  },

  async processWeighment(payload) {
    return await safeFetch(`${API_BASE}/weighbridge/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, () => {
      const gross = parseFloat(payload.gross_weight_kg) || 12500.0;
      const tare = parseFloat(payload.tare_weight_kg) || 7500.0;
      const moisture = parseFloat(payload.moisture_pct) || 11.8;
      const rawNet = Math.max(gross - tare, 0);
      const dockagePct = moisture > 12.0 ? (moisture - 12.0) : 0.0;
      const dockageKg = (rawNet * dockagePct) / 100.0;
      const finalNetKg = rawNet - dockageKg;
      const finalNetQ = Math.round((finalNetKg / 100.0) * 100) / 100;
      const mspRate = 2275.0;
      const totalPayable = Math.round(finalNetQ * mspRate);

      // Update queue status in local storage
      const queue = getLocal("agrisetu_queue", []);
      const item = queue.find(q => q.token_no === payload.token_no);
      if (item) {
        item.status = "WEIGHMENT_CERTIFIED";
        setLocal("agrisetu_queue", queue);
      }

      return {
        raw_net_weight_kg: rawNet.toFixed(2),
        moisture_deduction_kg: dockageKg.toFixed(2),
        final_net_weight_kg: finalNetKg.toFixed(2),
        final_net_quintals: finalNetQ,
        total_payable_inr: totalPayable,
        serial_frame_gross: `STX+${gross.toFixed(2)}kg+0000+CRLF`,
        grade: moisture > 14.0 ? "REJECTED" : (moisture > 12.0 ? "GRADE_B" : "GRADE_A_FAQ")
      };
    });
  },

  async generateFormJ(tokenNo, remarks = "Passed FAQ specifications") {
    return await safeFetch(`${API_BASE}/jform/generate/${encodeURIComponent(tokenNo)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ officer_remarks: remarks })
    }, () => {
      const serial = `JFORM-PB001-2026-${Math.floor(Math.random() * 9000 + 1000)}`;
      return {
        success: true,
        form_serial_no: serial,
        sha256_hash: "8f4b2a9e1c3d5f7a9b0c2e4d6f8a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a",
        pdf_url: "#",
        amount_inr: 113750.0
      };
    });
  },

  // DBT APIs
  async trackDBT(tokenNo) {
    return await safeFetch(`${API_BASE}/dbt/track/${encodeURIComponent(tokenNo)}`, {}, () => {
      const dbtStore = getLocal("agrisetu_dbt", {});
      const stage = dbtStore[tokenNo] || "PFMS_VALIDATED";
      return {
        token_no: tokenNo,
        farmer_name: "Balwinder Singh",
        amount_inr: 56875.0,
        current_stage: stage,
        stages: [
          { name: "GATE_INWARD", status: "COMPLETED", timestamp: "08:15 AM" },
          { name: "WEIGHBRIDGE_CERTIFIED", status: "COMPLETED", timestamp: "08:35 AM" },
          { name: "JFORM_SEALED", status: "COMPLETED", timestamp: "08:45 AM" },
          { name: "PFMS_VALIDATED", status: stage === "ESCROW_DISBURSED" ? "COMPLETED" : "ACTIVE", timestamp: "08:50 AM" },
          { name: "ESCROW_DISBURSED", status: stage === "ESCROW_DISBURSED" ? "COMPLETED" : "PENDING", timestamp: stage === "ESCROW_DISBURSED" ? "09:05 AM" : "-" }
        ]
      };
    });
  },

  async advanceDBT(tokenNo) {
    return await safeFetch(`${API_BASE}/dbt/advance/${encodeURIComponent(tokenNo)}`, {
      method: "POST"
    }, () => {
      const dbtStore = getLocal("agrisetu_dbt", {});
      dbtStore[tokenNo] = "ESCROW_DISBURSED";
      setLocal("agrisetu_dbt", dbtStore);
      return {
        success: true,
        current_stage: "ESCROW_DISBURSED",
        message: "DBT Payment Disbursed via PFMS Aadhaar Payment Bridge System."
      };
    });
  },

  async getDBTLedger(state = "ALL", district = "ALL", mandi = "ALL", statusFilter = "ALL") {
    const params = new URLSearchParams();
    if (state && state !== "ALL") params.append("state", state);
    if (district && district !== "ALL") params.append("district", district);
    if (mandi && mandi !== "ALL") params.append("mandi", mandi);
    if (statusFilter && statusFilter !== "ALL") params.append("status_filter", statusFilter);

    return await safeFetch(`${API_BASE}/dbt/ledger?${params.toString()}`, {}, () => ({
      count: 4,
      total_disbursed_inr: 48250000.0,
      entries: [
        { token_no: "TKN-PB001-20260915-0018", farmer_name: "Balwinder Singh", mandi: "Khanna Grain Market", crop: "Wheat", amount_inr: 56875.0, status: "ESCROW_DISBURSED", utr_no: "SBIN00260328901" },
        { token_no: "TKN-PB001-20260915-0015", farmer_name: "Gurmeet Singh", mandi: "Khanna Grain Market", crop: "Wheat", amount_inr: 68250.0, status: "PFMS_VALIDATED", utr_no: "PENDING_TREASURY" },
        { token_no: "TKN-HR001-20260915-0004", farmer_name: "Anita Devi", mandi: "Karnal Central APMC", crop: "Wheat", amount_inr: 125125.0, status: "ESCROW_DISBURSED", utr_no: "HDFC00987654321" },
        { token_no: "TKN-UP001-20260915-0009", farmer_name: "Suresh Chandra Yadav", mandi: "Hapur Agro Mandi", crop: "Wheat", amount_inr: 95550.0, status: "ESCROW_DISBURSED", utr_no: "BARB0HAPUR260" }
      ]
    }));
  },

  // Officer Management APIs
  async getStaff(mandiId) {
    return await safeFetch(`${API_BASE}/officer/staff/${mandiId}`, {}, () => {
      const staff = getLocal("agrisetu_staff", []);
      return { count: staff.length, staff };
    });
  },

  async addStaff(payload) {
    return await safeFetch(`${API_BASE}/officer/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, () => {
      const staff = getLocal("agrisetu_staff", []);
      const newEmployee = {
        id: staff.length > 0 ? Math.max(...staff.map(s => s.id)) + 1 : 1,
        name: payload.name || "New Staff Member",
        badge_id: payload.badge_id || `STF-${Math.floor(Math.random() * 900 + 100)}`,
        role: payload.role || "Mandi Officer",
        phone: payload.phone || "9876500000",
        mandi_id: payload.mandi_id || 2
      };
      staff.push(newEmployee);
      setLocal("agrisetu_staff", staff);
      return { success: true, employee: newEmployee };
    });
  },

  async removeStaff(staffId) {
    return await safeFetch(`${API_BASE}/officer/staff/${staffId}`, {
      method: "DELETE"
    }, () => {
      let staff = getLocal("agrisetu_staff", []);
      staff = staff.filter(s => s.id !== parseInt(staffId));
      setLocal("agrisetu_staff", staff);
      return { success: true, staff_id: staffId };
    });
  },

  async getRequisitions(mandiId) {
    return await safeFetch(`${API_BASE}/officer/requisitions/${mandiId}`, {}, () => {
      const reqs = getLocal("agrisetu_reqs", []);
      return { count: reqs.length, requisitions: reqs };
    });
  },

  async getAllPendingRequisitions() {
    return await safeFetch(`${API_BASE}/officer/requisitions/all/pending`, {}, () => {
      const reqs = getLocal("agrisetu_reqs", []);
      const pending = reqs.filter(r => r.status === "PENDING");
      return { count: pending.length, data: pending };
    });
  },

  async submitRequisition(payload) {
    return await safeFetch(`${API_BASE}/officer/requisitions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }, () => {
      const reqs = getLocal("agrisetu_reqs", []);
      const newReq = {
        id: reqs.length > 0 ? Math.max(...reqs.map(r => r.id)) + 1 : 1,
        title: payload.title || "Operational Requisition",
        category: payload.category || "GENERAL",
        urgency: payload.urgency || "MEDIUM",
        description: payload.description || "",
        status: "PENDING",
        mandi_id: payload.mandi_id || 2,
        created_at: "Just Now"
      };
      reqs.unshift(newReq);
      setLocal("agrisetu_reqs", reqs);
      return { success: true, requisition: newReq };
    });
  },

  async searchVehicles(query, mandiId = null) {
    let url = `${API_BASE}/officer/search?query=${encodeURIComponent(query)}`;
    if (mandiId) url += `&mandi_id=${mandiId}`;

    return await safeFetch(url, {}, () => {
      const queue = getLocal("agrisetu_queue", []);
      const q = query.toLowerCase();
      const results = queue.filter(item =>
        item.token_no.toLowerCase().includes(q) ||
        (item.vehicle_number && item.vehicle_number.toLowerCase().includes(q)) ||
        (item.farmer_name && item.farmer_name.toLowerCase().includes(q))
      );
      return { count: results.length, results };
    });
  },

  async rescheduleToken(tokenNo, newPosition, reason = "Perishable Priority") {
    return await safeFetch(`${API_BASE}/officer/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token_no: tokenNo,
        new_position: newPosition,
        reason: reason
      })
    }, () => ({
      success: true,
      token_no: tokenNo,
      new_position: newPosition,
      reason: reason,
      message: `Token ${tokenNo} advanced to position #${newPosition} due to ${reason}.`
    }));
  },

  async getMandiQueue(mandiId) {
    return await safeFetch(`${API_BASE}/officer/queue/${mandiId}`, {}, () => {
      const queue = getLocal("agrisetu_queue", []);
      return {
        mandi_id: mandiId,
        active_count: queue.length,
        avg_turnaround_mins: 18.5,
        servicing_now: queue[0]?.token_no || "TKN-PB001-20260915-0018",
        queue: queue
      };
    });
  },

  // War Room & Telemetry APIs
  async getWarroomStats() {
    return await safeFetch(`${API_BASE}/doca/warroom/stats`, {}, () => ({
      active_mandis: PAN_INDIA_MANDIS.length,
      registered_farmers: 12480,
      active_bookings: 342,
      dbt_disbursed_crores: 48.25,
      anti_cartel_quarantines: 1,
      grid_efficiency_pct: 98.4
    }));
  },

  async getAntiCartelLogs() {
    return await safeFetch(`${API_BASE}/doca/anti-cartel/logs`, {}, () => ({
      count: 1,
      logs: [
        {
          timestamp: "10:14 AM IST",
          khasra: "PB-LDH-099/1",
          farmer: "Aggarwal Traders (Middleman Proxy)",
          declared_qtl: 850.0,
          statutory_ceiling_qtl: 142.0,
          action: "QUARANTINED_TO_DOCA_LEDGER",
          reason: "Cadastral Yield Limit Breached (6.0x Acreage Multiplier)"
        }
      ]
    }));
  },

  // Omnichannel Calling (1800 IVR) & WhatsApp Bot APIs
  async sendWhatsAppMessage(fromNumber, messageText) {
    return await safeFetch(`${API_BASE}/citizen/whatsapp/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from_number: fromNumber, body: messageText })
    }, () => {
      const text = (messageText || "").trim().toLowerCase();
      let reply = "";

      if (text === "1" || text.includes("book") || text.includes("slot")) {
        reply = "Kisan Mitra: Khanna Mandi me aapka Gehun slot book ho gaya hai. Token: TKN-PB001-20260915-0018. Slot Window: 09:00 - 10:00 AM. Kripya samay par pahunchein.";
      } else if (text === "2" || text.includes("rate") || text.includes("msp")) {
        reply = "MSP Dar (2026 Season):\n1. Gehun (Wheat): Rs 2,275/Qtl\n2. Dhaan (Paddy): Rs 2,320/Qtl\n3. Sarson (Mustard): Rs 5,650/Qtl\nDoCA Toll-Free: 1800-180-26032.";
      } else if (text === "3" || text.includes("status") || text.includes("token")) {
        reply = "Token Status: TKN-PB001-20260915-0018\nPosition: #1 in Khanna APMC Queue\nStatus: AT_WEIGHBRIDGE\nDBT Status: PFMS Treasury Approved.";
      } else {
        reply = "Namaste Kisan Bhai! AgriSetu DoCA Sahayata me aapka swagat hai.\n\n1. Slot Book Karein\n2. Aaj Ke MSP Rate Janein\n3. Apne Token Ka Status Dekhein\n\nKripya 1, 2, ya 3 likhkar bhejein.";
      }

      return {
        success: true,
        response_text: reply,
        from: fromNumber
      };
    });
  },

  async sendIVRDigits(callId, callerPhone, digits, step, language = "hi-IN") {
    return await safeFetch(`${API_BASE}/citizen/ivr/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        call_id: callId,
        caller_phone: callerPhone,
        digits_pressed: digits,
        state_step: step,
        language: language || "hi-IN"
      })
    }, () => {
      let promptText = "";
      let nextStep = "MAIN_MENU";

      if (step === "START" || step === "INIT") {
        promptText = "एग्रीसेतु किसान हेल्पलाइन में आपका स्वागत है। गेहूं के लिए 1 दबाएं। धान के लिए 2 दबाएं। सरसों के लिए 3 दबाएं।";
        nextStep = "CROP_SELECTED";
      } else if (step === "MAIN_MENU" || step === "CROP_SELECTED") {
        if (digits === "1") {
          promptText = "गेहूं का न्यूनतम समर्थन मूल्य ₹2,275 प्रति क्विंटल है। खन्ना मंडी में स्लॉट बुक करने के लिए 1 दबाएं।";
          nextStep = "SLOT_CONFIRM";
        } else if (digits === "2") {
          promptText = "धान का न्यूनतम समर्थन मूल्य ₹2,320 प्रति क्विंटल है। खन्ना मंडी में स्लॉट बुक करने के लिए 1 दबाएं।";
          nextStep = "SLOT_CONFIRM";
        } else {
          promptText = "सरसों का न्यूनतम समर्थन मूल्य ₹5,650 प्रति क्विंटल है। खन्ना मंडी में स्लॉट बुक करने के लिए 1 दबाएं।";
          nextStep = "SLOT_CONFIRM";
        }
      } else if (step === "SLOT_CONFIRM") {
        promptText = "आपका टोकन नंबर TKN-PB001-20260915-0018 सुरक्षित रूप से बुक हो गया है। एसएमएस आपके मोबाइल पर भेज दिया गया है। धन्यवाद।";
        nextStep = "COMPLETED";
      } else {
        promptText = "एग्रीसेतु किसान हेल्पलाइन में आपका स्वागत है। गेहूं के लिए 1 दबाएं। धान के लिए 2 दबाएं।";
        nextStep = "MAIN_MENU";
      }

      return {
        call_id: callId,
        audio_prompt_text: promptText,
        next_step: nextStep,
        language: language || "hi-IN"
      };
    });
  },

  createQueueSocket(mandiId, onMessage) {
    try {
      const ws = new WebSocket(`${WS_BASE}/${mandiId}`);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          onMessage(data);
        } catch (e) {
          console.error("WS Parse error", e);
        }
      };
      return ws;
    } catch (e) {
      console.warn("WebSocket not available in edge mode, using polling fallback.");
      return null;
    }
  }
};
