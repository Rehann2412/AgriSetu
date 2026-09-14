"""
Database Module for AgriSetu Web
SQLAlchemy ORM + SQLite with Write-Ahead Logging (WAL) & Baseline Seed Data
"""
import os
import hashlib
from datetime import datetime, date, timedelta
from typing import Generator
from sqlalchemy import (
    create_engine, Column, Integer, String, Float, Boolean,
    DateTime, Date, Text, ForeignKey, CheckConstraint, event
)
from sqlalchemy.orm import declarative_base, sessionmaker, relationship, Session
from .config import DB_PATH, DATABASE_URL, MSP_RATES

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    pool_pre_ping=True
)

@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# --- ORM Models ---
class Farmer(Base):
    __tablename__ = "farmers"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(String(30), unique=True, index=True, nullable=False)
    aadhaar_hash = Column(String(64), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    mobile = Column(String(15), unique=True, index=True, nullable=False)
    state = Column(String(50), index=True, nullable=False)
    district = Column(String(50), index=True, nullable=False)
    village = Column(String(50), nullable=True)
    khasra_id = Column(String(50), index=True, nullable=False)
    total_land_acres = Column(Float, nullable=False)
    crop_type = Column(String(30), default="wheat")
    bank_name = Column(String(100), default="State Bank of India")
    bank_ifsc = Column(String(11), nullable=False)
    bank_account_no = Column(String(30), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    bookings = relationship("SlotBooking", back_populates="farmer", cascade="all, delete-orphan")
    dbt_transactions = relationship("DBTTransaction", back_populates="farmer")

    __table_args__ = (CheckConstraint("total_land_acres > 0", name="chk_land_positive"),)


class Mandi(Base):
    __tablename__ = "mandis"

    id = Column(Integer, primary_key=True, index=True)
    mandi_id = Column(String(30), unique=True, index=True, nullable=False)
    code = Column(String(10), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    district = Column(String(50), nullable=False)
    state = Column(String(50), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    operational_lanes = Column(Integer, default=6)
    service_rate_tons_hr = Column(Float, default=18.0)
    max_daily_capacity_quintals = Column(Float, default=10800.0)
    silo_capacity_mt = Column(Float, default=25000.0)
    current_stock_mt = Column(Float, default=14200.0)
    daily_intake_mt = Column(Float, default=1850.0)
    current_modal_price = Column(Float, default=2275.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    bookings = relationship("SlotBooking", back_populates="mandi")
    staff = relationship("MandiStaff", back_populates="mandi", cascade="all, delete-orphan")
    requisitions = relationship("MandiRequisition", back_populates="mandi", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("operational_lanes >= 1", name="chk_lanes_min"),
        CheckConstraint("service_rate_tons_hr > 0", name="chk_srv_positive"),
    )


class MandiStaff(Base):
    __tablename__ = "mandi_staff"

    id = Column(Integer, primary_key=True, index=True)
    mandi_id = Column(Integer, ForeignKey("mandis.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    role = Column(String(50), nullable=False)  # Scale Operator, Gatekeeper, Quality Assayer, Security Officer
    badge_id = Column(String(30), unique=True, index=True, nullable=False)
    mobile = Column(String(15), nullable=True)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    mandi = relationship("Mandi", back_populates="staff")


class MandiRequisition(Base):
    __tablename__ = "mandi_requisitions"

    id = Column(Integer, primary_key=True, index=True)
    mandi_id = Column(Integer, ForeignKey("mandis.id", ondelete="CASCADE"), nullable=False)
    category = Column(String(50), nullable=False)  # Equipment / Scale, Security / Staff, Storage / Silo, Complaint
    subject = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    priority = Column(String(20), default="HIGH")  # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String(20), default="PENDING")  # PENDING, APPROVED, DISPATCHED, RESOLVED
    submitted_by = Column(String(100), default="Mandi Secretary")
    admin_response = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    mandi = relationship("Mandi", back_populates="requisitions")


class SlotBooking(Base):
    __tablename__ = "slot_bookings"

    id = Column(Integer, primary_key=True, index=True)
    token_no = Column(String(40), unique=True, index=True, nullable=False)
    farmer_id = Column(Integer, ForeignKey("farmers.id", ondelete="RESTRICT"), nullable=False)
    mandi_id = Column(Integer, ForeignKey("mandis.id", ondelete="RESTRICT"), nullable=False)
    crop_type = Column(String(30), nullable=False)
    booked_quantity_quintals = Column(Float, nullable=False)
    booked_date = Column(Date, nullable=False)
    slot_window = Column(String(30), nullable=False)
    queue_position = Column(Integer, default=1)
    vehicle_type = Column(String(30), default="tractor")
    vehicle_number = Column(String(30), nullable=True)
    num_bags = Column(Integer, default=50)
    status = Column(String(20), default="BOOKED", index=True)  # BOOKED, ARRIVED, WEIGHED, COMPLETED, CANCELLED
    arrival_time = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    farmer = relationship("Farmer", back_populates="bookings")
    mandi = relationship("Mandi", back_populates="bookings")
    weighment_record = relationship("WeighmentRecord", back_populates="booking", uselist=False, cascade="all, delete-orphan")
    jform = relationship("JForm", back_populates="booking", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (CheckConstraint("booked_quantity_quintals > 0", name="chk_qty_positive"),)


class WeighmentRecord(Base):
    __tablename__ = "weighment_records"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("slot_bookings.id", ondelete="CASCADE"), unique=True, nullable=False)
    gross_weight_kg = Column(Float, nullable=False)
    tare_weight_kg = Column(Float, default=0.0)
    net_weight_kg = Column(Float, default=0.0)
    moisture_pct = Column(Float, default=12.0)
    faq_grade = Column(String(20), default="A")
    deduction_kg = Column(Float, default=0.0)
    final_payable_quintals = Column(Float, default=0.0)
    msp_rate_per_quintal = Column(Float, default=2275.0)
    gross_timestamp = Column(DateTime, default=datetime.utcnow)
    tare_timestamp = Column(DateTime, nullable=True)
    officer_id = Column(String(30), default="OFF-SCALE-001")
    weighbridge_id = Column(String(50), default="WB-RS232-01")
    moisture_sensor_id = Column(String(50), default="MS-RS232-02")

    booking = relationship("SlotBooking", back_populates="weighment_record")

    __table_args__ = (
        CheckConstraint("gross_weight_kg > 0", name="chk_gross_positive"),
        CheckConstraint("moisture_pct >= 0 AND moisture_pct <= 100", name="chk_moisture_range"),
    )


class JForm(Base):
    __tablename__ = "jforms"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("slot_bookings.id", ondelete="CASCADE"), unique=True, nullable=False)
    form_serial_no = Column(String(50), unique=True, index=True, nullable=False)
    sha256_hash = Column(String(64), index=True, nullable=False)
    msp_rate = Column(Float, nullable=False)
    total_payout_inr = Column(Float, nullable=False)
    pdf_path = Column(String(255), nullable=False)
    qr_payload = Column(Text, nullable=True)
    generated_at = Column(DateTime, default=datetime.utcnow)

    booking = relationship("SlotBooking", back_populates="jform")
    dbt_transaction = relationship("DBTTransaction", back_populates="jform", uselist=False)


class DBTTransaction(Base):
    __tablename__ = "dbt_transactions"

    id = Column(Integer, primary_key=True, index=True)
    jform_id = Column(Integer, ForeignKey("jforms.id", ondelete="RESTRICT"), unique=True, nullable=False)
    farmer_id = Column(Integer, ForeignKey("farmers.id", ondelete="RESTRICT"), nullable=False)
    amount_inr = Column(Float, nullable=False)
    pfms_batch_no = Column(String(50), nullable=True)
    status = Column(String(30), default="SANCTIONED", index=True)  # SANCTIONED, PFMS_VALIDATED, APBS_ROUTED, BANK_CREDITED, VERIFIED
    utr_number = Column(String(30), nullable=True, index=True)
    sanctioned_at = Column(DateTime, default=datetime.utcnow)
    pfms_created_at = Column(DateTime, nullable=True)
    npci_routed_at = Column(DateTime, nullable=True)
    credited_at = Column(DateTime, nullable=True)

    jform = relationship("JForm", back_populates="dbt_transaction")
    farmer = relationship("Farmer", back_populates="dbt_transactions")

    __table_args__ = (CheckConstraint("amount_inr > 0", name="chk_amt_positive"),)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String(30), nullable=False)
    entity_id = Column(Integer, nullable=False)
    action = Column(String(50), index=True, nullable=False)
    details_json = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db_and_seed():
    """Create all tables and insert baseline seed data."""
    from sqlalchemy import text
    with engine.connect() as conn:
        for col, col_type in [
            ("silo_capacity_mt", "FLOAT DEFAULT 25000.0"),
            ("current_stock_mt", "FLOAT DEFAULT 14200.0"),
            ("daily_intake_mt", "FLOAT DEFAULT 1850.0"),
            ("current_modal_price", "FLOAT DEFAULT 2275.0")
        ]:
            try:
                conn.execute(text(f"ALTER TABLE mandis ADD COLUMN {col} {col_type}"))
                conn.commit()
            except Exception:
                pass

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Mandi).count() == 0:
            mandis = [
                Mandi(mandi_id="MANDI-HR-001", code="KNL", name="Karnal Central APMC", district="Karnal", state="Haryana",
                      latitude=29.6857, longitude=76.9905, operational_lanes=6, service_rate_tons_hr=18.0, max_daily_capacity_quintals=10800.0,
                      silo_capacity_mt=35000.0, current_stock_mt=19200.0, daily_intake_mt=1850.0, current_modal_price=2275.0),
                Mandi(mandi_id="MANDI-PB-001", code="KHN", name="Khanna Grain Market", district="Ludhiana", state="Punjab",
                      latitude=30.6942, longitude=76.2167, operational_lanes=8, service_rate_tons_hr=24.0, max_daily_capacity_quintals=19200.0,
                      silo_capacity_mt=60000.0, current_stock_mt=38500.0, daily_intake_mt=3200.0, current_modal_price=2275.0),
                Mandi(mandi_id="MANDI-UP-001", code="HPR", name="Hapur Agro Mandi", district="Hapur", state="Uttar Pradesh",
                      latitude=28.7307, longitude=77.7750, operational_lanes=4, service_rate_tons_hr=12.0, max_daily_capacity_quintals=4800.0,
                      silo_capacity_mt=25000.0, current_stock_mt=14800.0, daily_intake_mt=1200.0, current_modal_price=2310.0),
                Mandi(mandi_id="MANDI-MP-001", code="IND", name="Indore Choithram Mandi", district="Indore", state="Madhya Pradesh",
                      latitude=22.7196, longitude=75.8577, operational_lanes=7, service_rate_tons_hr=21.0, max_daily_capacity_quintals=14000.0,
                      silo_capacity_mt=45000.0, current_stock_mt=26500.0, daily_intake_mt=2400.0, current_modal_price=2450.0),
                Mandi(mandi_id="MANDI-MH-001", code="NSK", name="Nashik Lasalgaon APMC", district="Nashik", state="Maharashtra",
                      latitude=20.0988, longitude=74.2323, operational_lanes=6, service_rate_tons_hr=18.0, max_daily_capacity_quintals=12000.0,
                      silo_capacity_mt=30000.0, current_stock_mt=17800.0, daily_intake_mt=1950.0, current_modal_price=2180.0),
                Mandi(mandi_id="MANDI-RJ-001", code="KTA", name="Kota APMC Hub", district="Kota", state="Rajasthan",
                      latitude=25.2138, longitude=75.8648, operational_lanes=5, service_rate_tons_hr=15.0, max_daily_capacity_quintals=7500.0,
                      silo_capacity_mt=28000.0, current_stock_mt=15200.0, daily_intake_mt=1400.0, current_modal_price=5650.0),
                Mandi(mandi_id="MANDI-GJ-001", code="UNJ", name="Unjha Commercial Yard", district="Mehsana", state="Gujarat",
                      latitude=23.8037, longitude=72.3927, operational_lanes=6, service_rate_tons_hr=19.0, max_daily_capacity_quintals=11500.0,
                      silo_capacity_mt=32000.0, current_stock_mt=18900.0, daily_intake_mt=1650.0, current_modal_price=7121.0),
                Mandi(mandi_id="MANDI-AP-001", code="GNT", name="Guntur Chilli Yard", district="Guntur", state="Andhra Pradesh",
                      latitude=16.3067, longitude=80.4365, operational_lanes=6, service_rate_tons_hr=20.0, max_daily_capacity_quintals=12000.0,
                      silo_capacity_mt=36000.0, current_stock_mt=21000.0, daily_intake_mt=2100.0, current_modal_price=8000.0),
                Mandi(mandi_id="MANDI-KA-001", code="DVG", name="Davangere Grain Market", district="Davangere", state="Karnataka",
                      latitude=14.4644, longitude=75.9218, operational_lanes=5, service_rate_tons_hr=16.0, max_daily_capacity_quintals=9000.0,
                      silo_capacity_mt=26000.0, current_stock_mt=13400.0, daily_intake_mt=1300.0, current_modal_price=2320.0),
                Mandi(mandi_id="MANDI-WB-001", code="BDW", name="Burdwan Rice Hub", district="Purba Bardhaman", state="West Bengal",
                      latitude=23.2324, longitude=87.8615, operational_lanes=5, service_rate_tons_hr=15.0, max_daily_capacity_quintals=8500.0,
                      silo_capacity_mt=29000.0, current_stock_mt=16100.0, daily_intake_mt=1550.0, current_modal_price=2320.0),
            ]
            db.add_all(mandis)
            db.commit()

            # Seed Initial Mandi Staff & Requisitions
            mandi_khn = db.query(Mandi).filter_by(code="KHN").first()
            mandi_hpr = db.query(Mandi).filter_by(code="HPR").first()

            if mandi_khn:
                db.add_all([
                    MandiStaff(mandi_id=mandi_khn.id, name="Jaspreet Singh", role="Scale Operator", badge_id="STF-KHN-01", mobile="9876500001", active=True),
                    MandiStaff(mandi_id=mandi_khn.id, name="Satnam Verma", role="Quality Assayer", badge_id="STF-KHN-02", mobile="9876500002", active=True),
                    MandiStaff(mandi_id=mandi_khn.id, name="Harbhajan Lal", role="Gatekeeper", badge_id="STF-KHN-03", mobile="9876500003", active=True),
                    MandiStaff(mandi_id=mandi_khn.id, name="Balwant Gill", role="Security Officer", badge_id="STF-KHN-04", mobile="9876500004", active=True),
                    MandiRequisition(mandi_id=mandi_khn.id, category="Equipment / Scale", subject="Request for Secondary Weighbridge Calibration Unit",
                                     description="During peak wheat arrival, Lane 3 requires recalibration check to comply with Weights and Measures Act.",
                                     priority="HIGH", status="PENDING", submitted_by="Mandi Secretary (Khanna)")
                ])

            if mandi_hpr:
                db.add_all([
                    MandiStaff(mandi_id=mandi_hpr.id, name="Rajendra Tyagi", role="Scale Operator", badge_id="STF-HPR-01", mobile="9876500011", active=True),
                    MandiStaff(mandi_id=mandi_hpr.id, name="Anil Saxena", role="Gatekeeper", badge_id="STF-HPR-02", mobile="9876500012", active=True),
                    MandiRequisition(mandi_id=mandi_hpr.id, category="Security / Staff", subject="Additional Evening Gate Security",
                                     description="Need 2 additional security personnel at West Gate due to sugarcane tractor traffic intersection.",
                                     priority="MEDIUM", status="PENDING", submitted_by="Mandi Secretary (Hapur)")
                ])
            db.commit()

        if db.query(Farmer).count() == 0:
            farmers = [
                Farmer(farmer_id="FRM-2026-HR-000142", aadhaar_hash=hashlib.sha256(b"234567890123").hexdigest(),
                       name="Ramesh Kumar Sharma", mobile="9876543210", state="Haryana", district="Karnal", village="Nilokheri",
                       khasra_id="KH-HR-2026-1547", total_land_acres=5.5, crop_type="wheat",
                       bank_name="State Bank of India", bank_ifsc="SBIN0001234", bank_account_no="30123456789"),
                Farmer(farmer_id="FRM-2026-PB-000219", aadhaar_hash=hashlib.sha256(b"345678901234").hexdigest(),
                       name="Gurpreet Singh", mobile="9876543211", state="Punjab", district="Ludhiana", village="Samrala",
                       khasra_id="KH-PB-2026-0891", total_land_acres=12.0, crop_type="wheat",
                       bank_name="Punjab National Bank", bank_ifsc="PUNB0123456", bank_account_no="40123456789"),
                Farmer(farmer_id="FRM-2026-UP-000312", aadhaar_hash=hashlib.sha256(b"456789012345").hexdigest(),
                       name="Suresh Yadav", mobile="9876543212", state="Uttar Pradesh", district="Hapur", village="Pilkhuwa",
                       khasra_id="KH-UP-2026-3120", total_land_acres=3.2, crop_type="wheat",
                       bank_name="Bank of Baroda", bank_ifsc="BARB0HAPURX", bank_account_no="50123456789"),
                Farmer(farmer_id="FRM-2026-RJ-000451", aadhaar_hash=hashlib.sha256(b"567890123456").hexdigest(),
                       name="Bhagwan Lal Meena", mobile="9876543213", state="Rajasthan", district="Kota", village="Ladpura",
                       khasra_id="KH-RJ-2026-0672", total_land_acres=8.0, crop_type="mustard",
                       bank_name="Bank of India", bank_ifsc="BKID0002345", bank_account_no="60123456789"),
                Farmer(farmer_id="FRM-2026-AP-000508", aadhaar_hash=hashlib.sha256(b"678901234567").hexdigest(),
                       name="Venkata Reddy", mobile="9876543214", state="Andhra Pradesh", district="Guntur", village="Tenali",
                       khasra_id="KH-AP-2026-0201", total_land_acres=6.5, crop_type="paddy",
                       bank_name="Union Bank of India", bank_ifsc="UBIN0532145", bank_account_no="70123456789"),
            ]
            db.add_all(farmers)
            db.commit()

        if db.query(SlotBooking).count() == 0:
            mandi_hr = db.query(Mandi).filter_by(code="KNL").first()
            farmer_hr = db.query(Farmer).filter_by(khasra_id="KH-HR-2026-1547").first()
            mandi_pb = db.query(Mandi).filter_by(code="KHN").first()
            farmer_pb = db.query(Farmer).filter_by(khasra_id="KH-PB-2026-0891").first()
            mandi_up = db.query(Mandi).filter_by(code="HPR").first()
            farmer_up = db.query(Farmer).filter_by(khasra_id="KH-UP-2026-3120").first()

            today = date.today()
            tkn1 = SlotBooking(
                token_no="TKN-HR001-20260915-0042", farmer_id=farmer_hr.id, mandi_id=mandi_hr.id,
                crop_type="wheat", booked_quantity_quintals=25.0, booked_date=today, slot_window="09:00-10:00",
                queue_position=3, vehicle_type="tractor", vehicle_number="HR-05-AB-1234", num_bags=50,
                status="ARRIVED", arrival_time=datetime.utcnow() - timedelta(minutes=15)
            )
            tkn2 = SlotBooking(
                token_no="TKN-PB001-20260915-0018", farmer_id=farmer_pb.id, mandi_id=mandi_pb.id,
                crop_type="wheat", booked_quantity_quintals=50.0, booked_date=today, slot_window="08:00-09:00",
                queue_position=1, vehicle_type="truck", vehicle_number="PB-10-CD-5678", num_bags=100,
                status="COMPLETED", arrival_time=datetime.utcnow() - timedelta(hours=2)
            )
            tkn3 = SlotBooking(
                token_no="TKN-UP001-20260915-0005", farmer_id=farmer_up.id, mandi_id=mandi_up.id,
                crop_type="wheat", booked_quantity_quintals=15.0, booked_date=today, slot_window="11:00-12:00",
                queue_position=5, vehicle_type="trolley", vehicle_number="UP-14-EF-9012", num_bags=30,
                status="BOOKED"
            )
            db.add_all([tkn1, tkn2, tkn3])
            db.commit()

            # Seed completed weighment + Form-J + DBT for Gurpreet
            wb2 = WeighmentRecord(
                booking_id=tkn2.id, gross_weight_kg=12500.0, tare_weight_kg=7500.0, net_weight_kg=5000.0,
                moisture_pct=11.8, faq_grade="A", deduction_kg=0.0, final_payable_quintals=50.0,
                msp_rate_per_quintal=2275.0, tare_timestamp=datetime.utcnow() - timedelta(hours=1)
            )
            db.add(wb2)
            db.commit()

            jform2 = JForm(
                booking_id=tkn2.id, form_serial_no="JFORM-PB001-2026-0018",
                sha256_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                msp_rate=2275.0, total_payout_inr=113750.0,
                pdf_path=f"generated_jforms/JFORM-PB001-2026-0018.pdf",
                qr_payload="AGRISETU|FORM_J|SERIAL:JFORM-PB001-2026-0018|TOKEN:TKN-PB001-20260915-0018|QTY:50.0Q|INR:113750.00"
            )
            db.add(jform2)
            db.commit()

            dbt2 = DBTTransaction(
                jform_id=jform2.id, farmer_id=farmer_pb.id, amount_inr=113750.0,
                pfms_batch_no="PFMS-2026-PB-541289", status="BANK_CREDITED",
                utr_number="PFMS202684920153", credited_at=datetime.utcnow() - timedelta(minutes=30)
            )
            db.add(dbt2)
            db.commit()

    finally:
        db.close()


if __name__ == "__main__":
    print("[INIT] Creating database tables and seeding baseline data...")
    init_db_and_seed()
    print("[SUCCESS] AgriSetu Web database ready with WAL mode enabled!")
