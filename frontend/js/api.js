/**
 * AgriSetu Web - API Client & WebSocket Communication Bus
 * Strict Zero-Emoji Policy.
 */
const API_BASE = window.location.origin + "/api/v1";
const WS_BASE = (window.location.protocol === "https:" ? "wss://" : "ws://") + window.location.host + "/ws/queue";

export const API = {
  // Mandi & Hierarchy APIs
  async getLiveMandis(state = "") {
    const url = state ? `${API_BASE}/mandis/live?state=${encodeURIComponent(state)}` : `${API_BASE}/mandis/live`;
    const res = await fetch(url);
    return await res.json();
  },

  async getStates() {
    const res = await fetch(`${API_BASE}/hierarchy/states`);
    return await res.json();
  },

  async getDistricts(state) {
    const res = await fetch(`${API_BASE}/hierarchy/districts?state=${encodeURIComponent(state)}`);
    return await res.json();
  },

  async getMandis(state = "ALL", district = "ALL") {
    let url = `${API_BASE}/hierarchy/mandis`;
    const params = [];
    if (state && state !== "ALL") params.push(`state=${encodeURIComponent(state)}`);
    if (district && district !== "ALL") params.push(`district=${encodeURIComponent(district)}`);
    if (params.length > 0) url += `?${params.join("&")}`;
    const res = await fetch(url);
    return await res.json();
  },

  // Land Verification & Farmer APIs
  async getBhulekhGateways() {
    const res = await fetch(`${API_BASE}/bhulekh/gateways`);
    return await res.json();
  },

  async verifyKhasra(khasraNo, cropType = "wheat", declaredQty = 25.0) {
    const res = await fetch(`${API_BASE}/bhulekh/verify?khasra_no=${encodeURIComponent(khasraNo)}&crop_type=${encodeURIComponent(cropType)}&declared_qty=${declaredQty}`);
    return await res.json();
  },

  async registerFarmer(payload) {
    const res = await fetch(`${API_BASE}/farmers/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  // Booking & Queue APIs
  async bookSlot(payload) {
    const res = await fetch(`${API_BASE}/slots/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  async getTokenStatus(tokenNo) {
    const res = await fetch(`${API_BASE}/slots/token/${encodeURIComponent(tokenNo)}`);
    return await res.json();
  },

  async arriveAtGate(tokenNo, mandiId, vehicleNo = "HR-05-AB-1234") {
    const res = await fetch(`${API_BASE}/gate/arrive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token_no: tokenNo,
        mandi_id: mandiId,
        vehicle_number: vehicleNo,
        arrival_method: "GEOFENCE_AUTO"
      })
    });
    return await res.json();
  },

  async processWeighment(payload) {
    const res = await fetch(`${API_BASE}/weighbridge/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  async generateFormJ(tokenNo, remarks = "Passed FAQ specifications") {
    const res = await fetch(`${API_BASE}/jform/generate/${encodeURIComponent(tokenNo)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ officer_remarks: remarks })
    });
    return await res.json();
  },

  // DBT APIs
  async trackDBT(tokenNo) {
    const res = await fetch(`${API_BASE}/dbt/track/${encodeURIComponent(tokenNo)}`);
    return await res.json();
  },

  async advanceDBT(tokenNo) {
    const res = await fetch(`${API_BASE}/dbt/advance/${encodeURIComponent(tokenNo)}`, {
      method: "POST"
    });
    return await res.json();
  },

  async getDBTLedger(state = "ALL", district = "ALL", mandi = "ALL", statusFilter = "ALL") {
    const params = new URLSearchParams();
    if (state && state !== "ALL") params.append("state", state);
    if (district && district !== "ALL") params.append("district", district);
    if (mandi && mandi !== "ALL") params.append("mandi", mandi);
    if (statusFilter && statusFilter !== "ALL") params.append("status_filter", statusFilter);

    const res = await fetch(`${API_BASE}/dbt/ledger?${params.toString()}`);
    return await res.json();
  },

  // Officer Management APIs
  async getStaff(mandiId) {
    const res = await fetch(`${API_BASE}/officer/staff/${mandiId}`);
    return await res.json();
  },

  async addStaff(payload) {
    const res = await fetch(`${API_BASE}/officer/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  async removeStaff(staffId) {
    const res = await fetch(`${API_BASE}/officer/staff/${staffId}`, {
      method: "DELETE"
    });
    return await res.json();
  },

  async getRequisitions(mandiId) {
    const res = await fetch(`${API_BASE}/officer/requisitions/${mandiId}`);
    return await res.json();
  },

  async getAllPendingRequisitions() {
    const res = await fetch(`${API_BASE}/officer/requisitions/all/pending`);
    return await res.json();
  },

  async submitRequisition(payload) {
    const res = await fetch(`${API_BASE}/officer/requisitions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  async searchVehicles(query, mandiId = null) {
    let url = `${API_BASE}/officer/search?query=${encodeURIComponent(query)}`;
    if (mandiId) url += `&mandi_id=${mandiId}`;
    const res = await fetch(url);
    return await res.json();
  },

  async rescheduleToken(tokenNo, newPosition, reason = "Perishable Priority") {
    const res = await fetch(`${API_BASE}/officer/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token_no: tokenNo,
        new_position: newPosition,
        reason: reason
      })
    });
    return await res.json();
  },

  async getMandiQueue(mandiId) {
    const res = await fetch(`${API_BASE}/officer/queue/${mandiId}`);
    return await res.json();
  },

  // War Room & Telemetry APIs
  async getWarroomStats() {
    const res = await fetch(`${API_BASE}/doca/warroom/stats`);
    return await res.json();
  },

  async getAntiCartelLogs() {
    const res = await fetch(`${API_BASE}/doca/anti-cartel/logs`);
    return await res.json();
  },

  // Omnichannel APIs
  async sendWhatsAppMessage(fromNumber, messageText) {
    const res = await fetch(`${API_BASE}/citizen/whatsapp/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from_number: fromNumber, body: messageText })
    });
    return await res.json();
  },

  async sendIVRDigits(callId, callerPhone, digits, step, language = "hi-IN") {
    const res = await fetch(`${API_BASE}/citizen/ivr/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        call_id: callId,
        caller_phone: callerPhone,
        digits_pressed: digits,
        state_step: step,
        language: language || "hi-IN"
      })
    });
    return await res.json();
  },

  createQueueSocket(mandiId, onMessage) {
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
  }
};
