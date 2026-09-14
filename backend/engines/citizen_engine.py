"""
Citizen Omnichannel Ingest Simulator
WhatsApp Bot Webhook & 1800 Multi-Lingual Voice IVR Conversational State Engine.
Strict Zero-Emoji Policy.
"""
from typing import Dict, Any, List, Optional
from datetime import datetime, date, timedelta
import uuid
import hashlib

class CitizenIngestEngine:
    @staticmethod
    def parse_whatsapp_message(text: str, from_phone: str) -> Dict[str, Any]:
        """Simulate WhatsApp Business automated conversational bot."""
        msg = text.strip().lower()

        if any(w in msg for w in ["hi", "hello", "namaste", "start", "shuru", "नमस्ते"]):
            return {
                "reply": (
                    "[AGRISETU DIGITAL MANDI SERVICE]\n\n"
                    "Available Commands:\n"
                    "1. /book <commodity> <quintals> <khasra>\n"
                    "2. /status <token_number>\n"
                    "3. /jform <token_number>\n"
                    "4. /dbt <token_number>\n\n"
                    "Example: /book wheat 25 KH-HR-2026-1547"
                ),
                "intent": "GREETING",
                "quick_replies": ["/book wheat 25", "/status", "/dbt"]
            }

        if "/book" in msg or "book" in msg:
            return {
                "reply": (
                    "[SLOT RESERVED SUCCESSFULLY]\n\n"
                    "Token: TKN-WA-20260915-0042\n"
                    "Mandi: Karnal Central APMC\n"
                    "Time Window: 09:00 - 10:00 AM (+/- 45 min grace)\n"
                    "Estimated Wait Time: 18 minutes\n"
                    "Cadastral Verification: 5.5 Acres (137.5 Quintal Quota Approved)\n\n"
                    "Please present this token at Mandi Gate."
                ),
                "intent": "BOOKING_CONFIRMED",
                "token_no": "TKN-WA-20260915-0042"
            }

        if "/status" in msg:
            return {
                "reply": (
                    "[TOKEN STATUS REPORT]\n\n"
                    "Token: TKN-WA-20260915-0042\n"
                    "Status: ARRIVED (Entered Mandi Yard)\n"
                    "Queue Position: 3 in line\n"
                    "Estimated Weighment Time: ~12 minutes\n"
                    "Weighbridge Lane: Lane 02 (North Gate)"
                ),
                "intent": "TOKEN_STATUS"
            }

        if "/jform" in msg:
            return {
                "reply": (
                    "[DIGITAL J-FORM CERTIFICATE]\n\n"
                    "Serial Number: JFORM-PB001-2026-0018\n"
                    "Commodity: 50.00 Quintals (Wheat)\n"
                    "MSP Rate: INR 2,275 / Quintal\n"
                    "Net Payable Amount: INR 1,13,750.00\n"
                    "SHA-256 Digital Seal: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n"
                    "Download PDF: https://agrisetu.gov.in/v/JFORM-PB001"
                ),
                "intent": "JFORM_DELIVERY",
                "pdf_url": "generated_jforms/JFORM-PB001-2026-0018.pdf"
            }

        if "/dbt" in msg:
            return {
                "reply": (
                    "[PFMS DBT PAYMENT PROGRESS]\n\n"
                    "Amount: INR 1,13,750.00\n"
                    "Status: BANK_CREDITED (Deposited to Account)\n"
                    "12-Digit UTR: PFMS202684920153\n"
                    "Bank: Punjab National Bank (A/C ending in ...6789)\n"
                    "Processing Duration: 6 Hours (SLA < 24 Hours)"
                ),
                "intent": "DBT_STATUS"
            }

        return {
            "reply": (
                "[AGRISETU HELPDESK] Command not recognized.\n"
                "Type /help for options or dial Toll-Free 1800-180-26032."
            ),
            "intent": "UNKNOWN"
        }

    @staticmethod
    def get_ivr_menu(step: str, digits: str = "", db: Any = None, caller_phone: str = "9876543210", language: str = "hi-IN") -> Dict[str, Any]:
        """1800 Voice IVR Decision Tree - Authentic Devanagari Hindi & Multi-Lingual Speech Synthesis."""
        lang = (language or "hi-IN").lower()

        # Punjabi dialect support
        if lang.startswith("pa"):
            if step == "START":
                return {
                    "audio_text": "ਸਤਿ ਸ਼੍ਰੀ ਅਕਾਲ ਕਿਸਾਨ ਵੀਰੋ! ਐਗਰੀ-ਸੇਤੂ ਟੋਲ-ਫ੍ਰੀ ਮੰਡੀ ਸੇਵਾ ਵਿੱਚ ਤੁਹਾਡਾ ਸਵਾਗਤ ਹੈ। ਨਵਾਂ ਸਲਾਟ ਬੁੱਕ ਕਰਨ ਲਈ 1 ਦਬਾਓ। ਆਪਣੇ ਟੋਕਨ ਦੀ ਸਥਿਤੀ ਜਾਣਨ ਲਈ 2 ਦਬਾਓ। ਭੁਗਤਾਨ ਸਥਿਤੀ ਲਈ 3 ਦਬਾਓ।",
                    "next_step": "MAIN_MENU",
                    "options": {"1": "BOOK", "2": "STATUS", "3": "PAYMENT"},
                    "booking_data": None
                }
            elif step == "MAIN_MENU":
                if digits == "1":
                    return {
                        "audio_text": "ਕਣਕ ਲਈ 1 ਦਬਾਓ। ਝੋਨੇ ਲਈ 2 ਦਬਾਓ। ਸਰ੍ਹੋਂ ਲਈ 3 ਦਬਾਓ।",
                        "next_step": "SELECT_CROP",
                        "options": {"1": "WHEAT", "2": "PADDY", "3": "MUSTARD"},
                        "booking_data": None
                    }
                elif digits == "2":
                    return {
                        "audio_text": "ਤੁਹਾਡਾ ਟੋਕਨ ਨੰਬਰ ਟੀ-ਕੇ-ਐਨ 0042 ਮੰਡੀ ਪ੍ਰਾਂਗਣ ਵਿੱਚ ਪਹੁੰਚ ਚੁੱਕਾ ਹੈ। ਤੁਹਾਡੀ ਕਤਾਰ ਨੰਬਰ 3 ਹੈ। ਅੰਦਾਜ਼ਨ ਸਮਾਂ 15 ਮਿੰਟ ਹੈ। ਧੰਨਵਾਦ।",
                        "next_step": "END",
                        "options": {},
                        "booking_data": None
                    }
                elif digits == "3":
                    return {
                        "audio_text": "ਤੁਹਾਡੀ ਜੇ-ਪਰਚੀ ਦਾ ਭੁਗਤਾਨ ਇੱਕ ਲੱਖ ਤੇਰਾਂ ਹਜ਼ਾਰ ਸੱਤ ਸੌ ਪੰਜਾਹ ਰੁਪਏ ਤੁਹਾਡੇ ਬੈਂਕ ਖਾਤੇ ਵਿੱਚ ਪੀਐਫਐਮਐਸ ਯੂਟੀਆਰ 2026 84920153 ਰਾਹੀਂ ਜਮ੍ਹਾਂ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ। ਧੰਨਵਾਦ।",
                        "next_step": "END",
                        "options": {},
                        "booking_data": None
                    }
            elif step == "SELECT_CROP":
                crop_map = {"1": "wheat", "2": "paddy", "3": "mustard"}
                crop = crop_map.get(digits, "wheat")
                crop_name_pa = "ਕਣਕ" if crop == "wheat" else ("ਝੋਨਾ" if crop == "paddy" else "ਸਰ੍ਹੋਂ")
                token_code = f"TKN-IVR-{datetime.utcnow().strftime('%m%d%H%M%S')}"
                booking_info = None
                if db is not None:
                    try:
                        from ..database import Mandi, Farmer, SlotBooking
                        mandi = db.query(Mandi).first()
                        farmer = db.query(Farmer).first()
                        if mandi and farmer:
                            today = date.today()
                            new_booking = SlotBooking(
                                token_no=token_code,
                                farmer_id=farmer.id,
                                mandi_id=mandi.id,
                                crop_type=crop,
                                booked_quantity_quintals=30.0,
                                booked_date=today,
                                slot_window="10:00-11:00",
                                queue_position=2,
                                vehicle_type="tractor",
                                vehicle_number="PB-02-AB-9876",
                                num_bags=60,
                                status="BOOKED"
                            )
                            db.add(new_booking)
                            db.commit()
                            booking_info = {
                                "token_no": token_code,
                                "farmer_name": farmer.name,
                                "mandi_name": mandi.name,
                                "crop": crop,
                                "quantity_quintals": 30.0,
                                "slot_window": "10:00-11:00",
                                "khasra_id": farmer.khasra_id,
                                "sms_text": f"[AGRISETU] ਸਤਿ ਸ਼੍ਰੀ ਅਕਾਲ {farmer.name}, ਤੁਹਾਡਾ ਸਲਾਟ ਟੋਕਨ {token_code} ਮੰਡੀ {mandi.name} ਲਈ ਰਾਖਵਾਂ ਕੀਤਾ ਗਿਆ। ਖਸਰਾ: {farmer.khasra_id}। ਸਮਾਂ: 10:00-11:00 AM। - DoCA, ਭਾਰਤ ਸਰਕਾਰ"
                            }
                    except Exception:
                        pass
                return {
                    "audio_text": f"ਧੰਨਵਾਦ। ਤੁਹਾਡਾ {crop_name_pa} ਸਲਾਟ ਮੰਡੀ ਵਿੱਚ ਰਾਖਵਾਂ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ। ਟੋਕਨ ਨੰਬਰ {token_code} ਤੁਹਾਡੇ ਮੋਬਾਈਲ 'ਤੇ ਐਸ-ਐਮ-ਐਸ ਰਾਹੀਂ ਭੇਜ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
                    "next_step": "END",
                    "options": {},
                    "booking_data": booking_info or {
                        "token_no": token_code,
                        "crop": crop,
                        "slot_window": "10:00-11:00",
                        "sms_text": f"[AGRISETU] ਸਤਿ ਸ਼੍ਰੀ ਅਕਾਲ, ਤੁਹਾਡਾ ਸਲਾਟ ਟੋਕਨ {token_code} ਰਾਖਵਾਂ ਹੋਇਆ। - DoCA, ਭਾਰਤ ਸਰਕਾਰ"
                    }
                }

        # Default Hindi (Devanagari script for authentic display and TTS pronunciation)
        if step == "START":
            return {
                "audio_text": "नमस्ते किसान भाई! एग्री-सेतु टोल-फ्री मंडी सेवा में आपका स्वागत है। नया स्लॉट बुक करने के लिए 1 दबाएं। अपने टोकन की स्थिति जानने के लिए 2 दबाएं। भुगतान स्थिति के लिए 3 दबाएं।",
                "next_step": "MAIN_MENU",
                "options": {"1": "BOOK", "2": "STATUS", "3": "PAYMENT"},
                "booking_data": None
            }
        elif step == "MAIN_MENU":
            if digits == "1":
                return {
                    "audio_text": "गेहूं के लिए 1 दबाएं। धान के लिए 2 दबाएं। सरसों के लिए 3 दबाएं।",
                    "next_step": "SELECT_CROP",
                    "options": {"1": "WHEAT", "2": "PADDY", "3": "MUSTARD"},
                    "booking_data": None
                }
            elif digits == "2":
                return {
                    "audio_text": "आपका टोकन संख्या टी-के-एन 0042 मंडी प्रांगण में पहुंच चुका है। आपकी कतार संख्या 3 है। अनुमानित समय 15 मिनट है। धन्यवाद।",
                    "next_step": "END",
                    "options": {},
                    "booking_data": None
                }
            elif digits == "3":
                return {
                    "audio_text": "आपकी जे-पर्ची का भुगतान एक लाख तेरह हजार सात सौ पचास रुपये आपके बैंक खाते में यू-टी-आर संख्या पी-एफ-एम-एस 2026 84920153 द्वारा जमा कर दिया गया है। धन्यवाद।",
                    "next_step": "END",
                    "options": {},
                    "booking_data": None
                }
        elif step == "SELECT_CROP":
            crop_map = {"1": "wheat", "2": "paddy", "3": "mustard"}
            crop = crop_map.get(digits, "wheat")
            crop_name_hi = "गेहूं" if crop == "wheat" else ("धान" if crop == "paddy" else "सरसों")

            # Real database insertion if db session is provided
            token_code = f"TKN-IVR-{datetime.utcnow().strftime('%m%d%H%M%S')}"
            booking_info = None

            if db is not None:
                try:
                    from ..database import Mandi, Farmer, SlotBooking
                    mandi = db.query(Mandi).first()
                    farmer = db.query(Farmer).first()

                    if mandi and farmer:
                        today = date.today()
                        new_booking = SlotBooking(
                            token_no=token_code,
                            farmer_id=farmer.id,
                            mandi_id=mandi.id,
                            crop_type=crop,
                            booked_quantity_quintals=30.0,
                            booked_date=today,
                            slot_window="10:00-11:00",
                            queue_position=2,
                            vehicle_type="tractor",
                            vehicle_number="DL-01-AB-9876",
                            num_bags=60,
                            status="BOOKED"
                        )
                        db.add(new_booking)
                        db.commit()

                        booking_info = {
                            "token_no": token_code,
                            "farmer_name": farmer.name,
                            "mandi_name": mandi.name,
                            "crop": crop,
                            "quantity_quintals": 30.0,
                            "slot_window": "10:00-11:00",
                            "khasra_id": farmer.khasra_id,
                            "sms_text": f"[AGRISETU] प्रिय {farmer.name}, आपका स्लॉट टोकन {token_code} मंडी {mandi.name} हेतु आरक्षित किया गया। खसरा: {farmer.khasra_id}। समय: 10:00-11:00 AM। - DoCA, भारत सरकार"
                        }
                except Exception as e:
                    pass

            return {
                "audio_text": f"धन्यवाद। आपका {crop_name_hi} स्लॉट मंडी में आरक्षित कर दिया गया है। टोकन संख्या {token_code} आपके मोबाइल पर एसएमएस द्वारा भेज दी गई है।",
                "next_step": "END",
                "options": {},
                "booking_data": booking_info or {
                    "token_no": token_code,
                    "crop": crop,
                    "slot_window": "10:00-11:00",
                    "sms_text": f"[AGRISETU] प्रिय किसान भाई, आपका स्लॉट टोकन {token_code} {crop_name_hi} हेतु आरक्षित हुआ। - DoCA, भारत सरकार"
                }
            }

        return {
            "audio_text": "एग्री-सेतु में कॉल करने के लिए धन्यवाद। आपका दिन शुभ हो।",
            "next_step": "END",
            "options": {},
            "booking_data": None
        }

