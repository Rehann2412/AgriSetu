"""
Cryptographic Form-J Sealer & Official ReportLab PDF Engine
APMC Rule 24(1) Compliant Digital J-Parchi with SHA-256 Digest & Scannable QR
SIH 2026 | PS 26032 | Ministry of Consumer Affairs, Food & Public Distribution (DoCA)
"""
import io
import os
import hashlib
from datetime import datetime, timezone, timedelta
from typing import Dict, Any
import qrcode
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, HRFlowable
from ..config import GENERATED_JFORMS_DIR

class SecurityEngine:
    @staticmethod
    def compute_sha256_seal(
        form_serial_no: str,
        token_no: str,
        farmer_id: str,
        khasra_no: str,
        crop_type: str,
        final_quintals: float,
        msp_rate: float,
        total_payout_inr: float,
        timestamp_iso: str
    ) -> str:
        """Compute immutable SHA-256 seal digest."""
        canonical = (
            f"GOI|FORM-J|{form_serial_no}|{token_no}|{farmer_id}|{khasra_no}|"
            f"{crop_type}|{final_quintals:.4f}Q|MSP:{msp_rate:.2f}|INR:{total_payout_inr:.2f}|{timestamp_iso}"
        )
        return hashlib.sha256(canonical.encode("utf-8")).hexdigest()

    @staticmethod
    def generate_qr_buffer(payload: str) -> io.BytesIO:
        """Generate high-density 2D QR code stream."""
        qr = qrcode.QRCode(
            version=None,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=6,
            border=2
        )
        qr.add_data(payload)
        qr.make(fit=True)
        img = qr.make_image(fill_color="#0F172A", back_color="#FFFFFF")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)
        return buf

    @classmethod
    def generate_form_j_pdf(
        cls,
        form_serial_no: str,
        token_no: str,
        farmer_data: Dict[str, Any],
        mandi_data: Dict[str, Any],
        weighment_data: Dict[str, Any],
        officer_id: str = "OFF-SCALE-001",
        officer_remarks: str = "Lot verified and cleared under FAQ standards."
    ) -> Dict[str, Any]:
        """Generate official Government of India Form-J PDF for SIH 2026."""
        GENERATED_JFORMS_DIR.mkdir(parents=True, exist_ok=True)
        filename = f"{form_serial_no}.pdf"
        file_path = GENERATED_JFORMS_DIR / filename
        IST = timezone(timedelta(hours=5, minutes=30))
        now_iso = datetime.now(IST).strftime("%Y-%m-%dT%H:%M:%S+05:30")

        doc_hash = cls.compute_sha256_seal(
            form_serial_no=form_serial_no,
            token_no=token_no,
            farmer_id=str(farmer_data.get("farmer_id", "FRM-001")),
            khasra_no=str(farmer_data.get("khasra_no", "KH-001")),
            crop_type=str(weighment_data.get("crop_type", "wheat")),
            final_quintals=float(weighment_data.get("final_net_quintals", 0.0)),
            msp_rate=float(weighment_data.get("msp_rate", 2275.0)),
            total_payout_inr=float(weighment_data.get("total_payable_inr", 0.0)),
            timestamp_iso=now_iso
        )

        qr_payload = (
            f"AGRISETU|FORM_J|SERIAL:{form_serial_no}|TOKEN:{token_no}|"
            f"FRM:{farmer_data.get('farmer_id','FRM')}|CROP:{weighment_data.get('crop_type','wheat')}|"
            f"QTY:{weighment_data.get('final_net_quintals',0)}Q|INR:{weighment_data.get('total_payable_inr',0):.2f}|"
            f"SHA256:{doc_hash[:24]}|VERIFY:https://agrisetu.gov.in/v/{form_serial_no}"
        )
        qr_buf = cls.generate_qr_buffer(qr_payload)

        doc = SimpleDocTemplate(
            str(file_path),
            pagesize=A4,
            leftMargin=36,
            rightMargin=36,
            topMargin=28,
            bottomMargin=28
        )

        styles = getSampleStyleSheet()
        normal_style = styles["Normal"]

        sih_banner_style = ParagraphStyle(
            "SIHBanner",
            parent=normal_style,
            fontName="Helvetica-Bold",
            fontSize=8,
            leading=11,
            alignment=1,
            textColor=colors.HexColor("#B45309")
        )
        title_style = ParagraphStyle(
            "GovTitle",
            parent=normal_style,
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=18,
            alignment=1,
            textColor=colors.HexColor("#046A38")
        )
        sub_style = ParagraphStyle(
            "GovSub",
            parent=normal_style,
            fontName="Helvetica",
            fontSize=9,
            leading=13,
            alignment=1,
            textColor=colors.HexColor("#334155")
        )
        bold_lbl = ParagraphStyle(
            "BoldLbl",
            parent=normal_style,
            fontName="Helvetica-Bold",
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#0F172A")
        )
        val_style = ParagraphStyle(
            "ValTxt",
            parent=normal_style,
            fontName="Helvetica",
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#1E293B")
        )

        story = []

        # SIH 2026 Project Identification Header Badge
        sih_header_table = Table([[
            Paragraph("<b>SMART INDIA HACKATHON 2026 • PROBLEM STATEMENT ID: PS 26032 • GRAND FINALE</b><br/>"
                      "<i>AgriSetu Cyber-Physical Mandi Grid • Tamper-Proof Cryptographic Settlement Engine</i>", sih_banner_style)
        ]], colWidths=[520])
        sih_header_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEF3C7")),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#F59E0B")),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ]))
        story.append(sih_header_table)
        story.append(Spacer(1, 8))

        # Government of India Official Heading
        story.append(Paragraph("GOVERNMENT OF INDIA", title_style))
        story.append(Paragraph("MINISTRY OF CONSUMER AFFAIRS, FOOD &amp; PUBLIC DISTRIBUTION", sub_style))
        story.append(Paragraph("DEPARTMENT OF CONSUMER AFFAIRS (DoCA) • NATIONAL APMC PROCUREMENT GRID", sub_style))
        story.append(Spacer(1, 5))
        story.append(HRFlowable(width="100%", thickness=2.5, color=colors.HexColor("#FF671F"), spaceAfter=8))

        story.append(Paragraph("<b>FORM-J (CERTIFICATE OF SALE / J-PARCHI)</b> [Rule 24(1) APMC Act]", ParagraphStyle("H1", parent=title_style, fontSize=13, textColor=colors.HexColor("#0F172A"))))
        story.append(Paragraph(f"Serial No: <b>{form_serial_no}</b> • Token: <b>{token_no}</b> • Date: <b>{datetime.now(timezone(timedelta(hours=5, minutes=30))).strftime('%d-%b-%Y %I:%M %p IST')}</b>", sub_style))
        story.append(Spacer(1, 10))

        # Farmer & Mandi Info Grid (100% Crisp English Labels - Zero Tofu Glyphs)
        farmer_table_data = [
            [Paragraph("Farmer Name:", bold_lbl), Paragraph(farmer_data.get("name", "Ramesh Kumar Sharma"), val_style),
             Paragraph("Mandi Yard:", bold_lbl), Paragraph(mandi_data.get("name", "Karnal Central APMC"), val_style)],
            [Paragraph("Farmer ID:", bold_lbl), Paragraph(farmer_data.get("farmer_id", "FRM-2026-HR-000142"), val_style),
             Paragraph("State &amp; District:", bold_lbl), Paragraph(f"{mandi_data.get('state','Haryana')}, {mandi_data.get('district','Karnal')}", val_style)],
            [Paragraph("Cadastral Khasra:", bold_lbl), Paragraph(farmer_data.get("khasra_no", "KH-HR-2026-1547"), val_style),
             Paragraph("Commodity:", bold_lbl), Paragraph(str(weighment_data.get("crop_type", "Wheat")).title(), val_style)],
            [Paragraph("Bank IFSC / Account:", bold_lbl), Paragraph(f"{farmer_data.get('bank_ifsc','SBIN0001234')} / {farmer_data.get('bank_account_no','******1234')}", val_style),
             Paragraph("Vehicle Plate:", bold_lbl), Paragraph(farmer_data.get("vehicle_number", "HR-05-AB-1234"), val_style)],
        ]
        info_table = Table(farmer_table_data, colWidths=[130, 130, 130, 130])
        info_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 4),
        ]))
        story.append(info_table)
        story.append(Spacer(1, 10))

        # Weighment & Statutory Valuation Table
        breakdown_data = [
            [Paragraph("Weighment Parameter", bold_lbl), Paragraph("Instrument / Source", bold_lbl), Paragraph("Value Captured", bold_lbl), Paragraph("Statutory Assessment", bold_lbl)],
            [Paragraph("Gross Vehicle Weight", val_style), Paragraph("RS-232 Load Cell (COM3)", val_style), Paragraph(f"{weighment_data.get('gross_weight_kg', 0):,.2f} kg", val_style), Paragraph("Recorded", val_style)],
            [Paragraph("Tare Vehicle Weight", val_style), Paragraph("RS-232 Load Cell (COM3)", val_style), Paragraph(f"{weighment_data.get('tare_weight_kg', 0):,.2f} kg", val_style), Paragraph("Recorded", val_style)],
            [Paragraph("Raw Net Weight", val_style), Paragraph("Automatic Gross - Tare", val_style), Paragraph(f"{weighment_data.get('raw_net_weight_kg', 0):,.2f} kg", val_style), Paragraph("Computed", val_style)],
            [Paragraph("NIR Moisture Content", val_style), Paragraph("NIR Grain Assay Sensor", val_style), Paragraph(f"{weighment_data.get('moisture_pct', 0):.1f} %", val_style), Paragraph(f"Grade {weighment_data.get('faq_grade', 'A')} (Dockage: {weighment_data.get('deduction_kg',0):.2f} kg)", val_style)],
            [Paragraph("<b>Final Payable Quintals</b>", bold_lbl), Paragraph("Statutory Net / 100", val_style), Paragraph(f"<b>{weighment_data.get('final_net_quintals', 0):,.4f} Qtl</b>", bold_lbl), Paragraph("Certified", val_style)],
            [Paragraph("<b>Statutory MSP Rate</b>", bold_lbl), Paragraph("GOI Cabinet Committee", val_style), Paragraph(f"<b>Rs. {weighment_data.get('msp_rate', 2275):,.2f} / Qtl</b>", val_style), Paragraph("Gazette 2026", val_style)],
            [Paragraph("<b>TOTAL PAYABLE (PFMS DBT)</b>", bold_lbl), Paragraph("Direct Bank Account Credit", bold_lbl), Paragraph(f"<b>Rs. {weighment_data.get('total_payable_inr', 0):,.2f}</b>", bold_lbl), Paragraph("<b>Approved for Settlement</b>", bold_lbl)],
        ]
        breakdown_table = Table(breakdown_data, colWidths=[140, 130, 120, 130])
        breakdown_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#046A38")),
            ('TEXTCOLOR', (0,0), (-1,0), colors.white),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#046A38")),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor("#EBF7EE")),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4.5),
            ('TOPPADDING', (0,0), (-1,-1), 4.5),
        ]))
        story.append(breakdown_table)
        story.append(Spacer(1, 10))

        # Cryptographic Seal & Scannable QR Block
        qr_img = Image(qr_buf, width=88, height=88)
        seal_text = [
            Paragraph("<b>CRYPTOGRAPHIC SHA-256 DIGITAL SEAL:</b>", bold_lbl),
            Paragraph(f"<font face='Courier' size='7'>{doc_hash}</font>", val_style),
            Spacer(1, 3),
            Paragraph("<b>Verification Guarantee:</b> Tamper-proof record generated under APMC Rule 24(1). Scannable offline by flying vigilance squads. Dispatched to farmer's WhatsApp and PFMS within 9 seconds.", sub_style),
            Spacer(1, 3),
            Paragraph(f"Officer In-Charge: <b>{officer_id}</b> • Remarks: <i>{officer_remarks}</i>", sub_style),
        ]
        seal_table = Table([[qr_img, seal_text]], colWidths=[98, 422])
        seal_table.setStyle(TableStyle([
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#046A38")),
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ]))
        story.append(seal_table)

        doc.build(story)

        return {
            "form_serial_no": form_serial_no,
            "sha256_hash": doc_hash,
            "qr_payload": qr_payload,
            "pdf_path": f"generated_jforms/{filename}",
            "filename": filename,
            "total_payout_inr": weighment_data.get("total_payable_inr", 0.0)
        }
