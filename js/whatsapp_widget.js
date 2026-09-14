/**
 * AgriSetu Web - WhatsApp Conversational Bot Simulator Widget
 */
import { API } from "./api.js";

export class WhatsAppWidget {
  constructor(chatBodyId, inputId, sendBtnId) {
    this.chatBody = document.getElementById(chatBodyId);
    this.input = document.getElementById(inputId);
    this.sendBtn = document.getElementById(sendBtnId);
    this.fromPhone = "9876543210";

    if (this.sendBtn && this.input) {
      this.sendBtn.addEventListener("click", () => this.handleSend());
      this.input.addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.handleSend();
      });
    }

    // Bind Quick Chips
    document.querySelectorAll(".wa-chip").forEach(chip => {
      chip.addEventListener("click", (e) => {
        const text = e.target.getAttribute("data-msg") || e.target.textContent;
        this.sendMessage(text);
      });
    });
  }

  async handleSend() {
    const text = this.input.value.trim();
    if (!text) return;
    this.input.value = "";
    await this.sendMessage(text);
  }

  async sendMessage(text) {
    this.appendMessage("user", text);

    try {
      const res = await API.sendWhatsAppMessage(this.fromPhone, text);
      const reply = res.response ? res.response.reply : "अनुरोध प्राप्त हुआ।";
      setTimeout(() => {
        this.appendMessage("bot", reply);
      }, 500);
    } catch (e) {
      this.appendMessage("bot", "सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।");
    }
  }

  appendMessage(sender, text) {
    if (!this.chatBody) return;
    const msgDiv = document.createElement("div");
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (sender === "user") {
      msgDiv.className = "flex justify-end mb-3";
      msgDiv.innerHTML = `
        <div class="bg-[#DCF8C6] text-[#0F172A] rounded-lg px-3 py-2 max-w-[80%] shadow text-sm">
          <p class="whitespace-pre-line">${text}</p>
          <div class="text-[10px] text-right text-gray-500 mt-1">${now} <span class="text-emerald-600 font-mono font-semibold">[DELIVERED]</span></div>
        </div>
      `;
    } else {
      msgDiv.className = "flex justify-start mb-3";
      msgDiv.innerHTML = `
        <div class="bg-white text-[#0F172A] rounded-lg px-3 py-2 max-w-[80%] shadow text-sm">
          <p class="whitespace-pre-line">${text.replace(/\*(.*?)\*/g, '<b>$1</b>')}</p>
          <div class="text-[10px] text-right text-gray-400 mt-1">${now}</div>
        </div>
      `;
    }

    this.chatBody.appendChild(msgDiv);
    this.chatBody.scrollTop = this.chatBody.scrollHeight;
  }
}
