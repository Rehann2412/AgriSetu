/**
 * AgriSetu Web - Leaflet.js GIS National Mandi Queue Radar
 */
export class MandiGISRadar {
  constructor(containerId) {
    this.containerId = containerId;
    this.map = null;
    this.markers = [];
    this.diversionLine = null;
    this.init();
  }

  init() {
    const el = document.getElementById(this.containerId);
    if (!el || typeof L === "undefined") return;

    // Center on Northern/Central India (Haryana/Punjab/UP/Rajasthan)
    this.map = L.map(this.containerId).setView([27.8, 77.5], 6);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '© OpenStreetMap | DoCA Mandi Grid'
    }).addTo(this.map);

    this.renderMandis([
      { id: "MANDI-HR-001", name: "Karnal Central APMC", state: "Haryana", lat: 29.6857, lng: 76.9905, lanes: 6, rho: 0.62, wait: 18, msp: 2275 },
      { id: "MANDI-PB-001", name: "Khanna Grain Market", state: "Punjab", lat: 30.6942, lng: 76.2167, lanes: 8, rho: 0.45, wait: 14, msp: 2275 },
      { id: "MANDI-UP-001", name: "Hapur Agro Mandi", state: "Uttar Pradesh", lat: 28.7307, lng: 77.7750, lanes: 4, rho: 0.78, wait: 26, msp: 2275 },
      { id: "MANDI-RJ-001", name: "Kota APMC Hub", state: "Rajasthan", lat: 25.2138, lng: 75.8648, lanes: 5, rho: 0.50, wait: 15, msp: 5650 },
      { id: "MANDI-AP-001", name: "Guntur Commercial Yard", state: "Andhra Pradesh", lat: 16.3067, lng: 80.4365, lanes: 6, rho: 0.58, wait: 19, msp: 2320 }
    ]);
  }

  renderMandis(mandis) {
    this.markers.forEach(m => this.map.removeLayer(m));
    this.markers = [];

    mandis.forEach(m => {
      let color = "#10B981"; // Green (Optimal)
      if (m.rho >= 0.85) color = "#EF4444"; // Red (Congested)
      else if (m.rho >= 0.70) color = "#F59E0B"; // Yellow

      const circle = L.circleMarker([m.lat, m.lng], {
        radius: 10 + (m.rho * 8),
        fillColor: color,
        color: "#FFFFFF",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.85
      }).addTo(this.map);

      circle.bindPopup(`
        <div style="font-family: Inter, sans-serif; font-size: 13px; line-height: 1.4;">
          <b style="color:#046A38; font-size:14px;">${m.name}</b><br/>
          <span style="color:#64748B;">${m.state} • ${m.lanes} Operational Lanes</span><hr style="margin:4px 0; border:0; border-top:1px solid #E2E8F0;"/>
          <b>Utilization (ρ):</b> ${(m.rho * 100).toFixed(0)}%<br/>
          <b>Est. Queue Wait:</b> <span style="color:#0F172A; font-weight:700;">${m.wait} mins</span><br/>
          <b>Current MSP:</b> ₹${m.msp}/Qtl
        </div>
      `);

      this.markers.push(circle);
    });
  }

  triggerCongestionSurge(isSurge) {
    if (isSurge) {
      // Re-render Karnal as heavily congested (rho=0.94) and show Haversine diversion line
      this.renderMandis([
        { id: "MANDI-HR-001", name: "Karnal Central APMC (SURGE)", state: "Haryana", lat: 29.6857, lng: 76.9905, lanes: 6, rho: 0.94, wait: 48, msp: 2275 },
        { id: "MANDI-HR-002", name: "Nilokheri Sub-Yard", state: "Haryana", lat: 29.8333, lng: 76.9167, lanes: 4, rho: 0.35, wait: 8, msp: 2275 },
        { id: "MANDI-PB-001", name: "Khanna Grain Market", state: "Punjab", lat: 30.6942, lng: 76.2167, lanes: 8, rho: 0.45, wait: 14, msp: 2275 },
        { id: "MANDI-UP-001", name: "Hapur Agro Mandi", state: "Uttar Pradesh", lat: 28.7307, lng: 77.7750, lanes: 4, rho: 0.78, wait: 26, msp: 2275 },
      ]);

      if (this.diversionLine) this.map.removeLayer(this.diversionLine);
      this.diversionLine = L.polyline([[29.6857, 76.9905], [29.8333, 76.9167]], {
        color: "#2563EB",
        weight: 3,
        dashArray: "6, 8"
      }).addTo(this.map);
      this.diversionLine.bindPopup("<b>Haversine Load Balancer:</b> 40 Tractors re-routed to Nilokheri Sub-Yard (16.4 km away), saving 40 min wait.");
    } else {
      if (this.diversionLine) this.map.removeLayer(this.diversionLine);
      this.init();
    }
  }
}
