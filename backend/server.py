from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, Response
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import jwt
import bcrypt
from io import BytesIO
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT
import csv
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'kappa-australia-secret-key-2026')
JWT_ALGORITHM = "HS256"

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"]

# ── Models ──────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    email: str
    password: str
    name: str
    role: str = "CLIENT"
    account_code: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str
    account_code: Optional[str] = None

class ProductCreate(BaseModel):
    title: str
    image: str = ""
    base_price: float = 0.0
    gary_id: str = ""
    bin_location: str = ""
    metadata: Dict[str, Any] = {}

class ProductUpdate(BaseModel):
    title: Optional[str] = None
    image: Optional[str] = None
    base_price: Optional[float] = None
    gary_id: Optional[str] = None
    bin_location: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

class OrderItem(BaseModel):
    product_id: str
    product_title: str
    gary_id: str = ""
    bin_location: str = ""
    sizes: Dict[str, int] = {}

class OrderCreate(BaseModel):
    po_number: str
    items: List[OrderItem]

class SchemaKeyCreate(BaseModel):
    key_name: str
    key_type: str = "text"
    label: str = ""
    required: bool = False

# ── Auth Helpers ────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str, name: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "name": name,
        "email": email,
        "exp": datetime.now(timezone.utc).timestamp() + 86400 * 7
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(authorization: str = None):
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        token = authorization.replace("Bearer ", "")
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

from fastapi import Header

async def auth_dependency(authorization: str = Header(None)):
    return await get_current_user(authorization)

def require_role(*roles):
    async def role_checker(user=Depends(auth_dependency)):
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# ── Auth Routes ─────────────────────────────────────────────────────────

@api_router.post("/auth/register")
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": data.email,
        "password": hash_password(data.password),
        "name": data.name,
        "role": data.role.upper(),
        "account_code": data.account_code or f"ACC-{user_id[:8].upper()}",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id, user_doc["role"], data.name, data.email)
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": data.email,
            "name": data.name,
            "role": user_doc["role"],
            "account_code": user_doc["account_code"]
        }
    }

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user["id"], user["role"], user["name"], user["email"])
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "account_code": user.get("account_code", "")
        }
    }

@api_router.get("/auth/me")
async def get_me(user=Depends(auth_dependency)):
    db_user = await db.users.find_one({"id": user["sub"]}, {"_id": 0, "password": 0})
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

# ── Product Routes ──────────────────────────────────────────────────────

@api_router.get("/products")
async def get_products():
    products = await db.products.find({}, {"_id": 0}).to_list(500)
    return products

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@api_router.post("/products")
async def create_product(data: ProductCreate, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    product_id = str(uuid.uuid4())
    product_doc = {
        "id": product_id,
        "title": data.title,
        "image": data.image,
        "base_price": data.base_price,
        "gary_id": data.gary_id,
        "bin_location": data.bin_location,
        "sizes": SIZES,
        "metadata": data.metadata,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.products.insert_one(product_doc)
    del product_doc["_id"]
    return product_doc

@api_router.put("/products/{product_id}")
async def update_product(product_id: str, data: ProductUpdate, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    result = await db.products.update_one({"id": product_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    return product

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# ── Order Routes ────────────────────────────────────────────────────────

@api_router.post("/orders")
async def create_order(data: OrderCreate, user=Depends(auth_dependency)):
    order_id = str(uuid.uuid4())
    total_units = 0
    items_list = []
    for item in data.items:
        item_total = sum(item.sizes.values())
        total_units += item_total
        items_list.append({
            "product_id": item.product_id,
            "product_title": item.product_title,
            "gary_id": item.gary_id,
            "bin_location": item.bin_location,
            "sizes": item.sizes,
            "total_units": item_total
        })
    order_doc = {
        "id": order_id,
        "client_id": user["sub"],
        "client_name": user["name"],
        "client_email": user["email"],
        "po_number": data.po_number,
        "items": items_list,
        "total_units": total_units,
        "status": "PENDING",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    del order_doc["_id"]
    return order_doc

@api_router.get("/orders")
async def get_orders(user=Depends(auth_dependency)):
    query = {} if user["role"] in ["ADMIN", "DEVELOPER"] else {"client_id": user["sub"]}
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, user=Depends(auth_dependency)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if user["role"] == "CLIENT" and order["client_id"] != user["sub"]:
        raise HTTPException(status_code=403, detail="Access denied")
    return order

@api_router.put("/orders/{order_id}/status")
async def update_order_status(order_id: str, status_data: dict, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    new_status = status_data.get("status", "")
    if new_status not in ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "COMPLETED"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    result = await db.orders.update_one({"id": order_id}, {"$set": {"status": new_status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"message": "Status updated", "status": new_status}

# ── Schema Manager Routes ──────────────────────────────────────────────

@api_router.get("/schema/keys")
async def get_schema_keys(user=Depends(require_role("ADMIN", "DEVELOPER"))):
    keys = await db.schema_keys.find({}, {"_id": 0}).to_list(100)
    return keys

@api_router.post("/schema/keys")
async def create_schema_key(data: SchemaKeyCreate, user=Depends(require_role("DEVELOPER"))):
    existing = await db.schema_keys.find_one({"key_name": data.key_name}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Key already exists")
    key_doc = {
        "id": str(uuid.uuid4()),
        "key_name": data.key_name,
        "key_type": data.key_type,
        "label": data.label or data.key_name.replace("_", " ").title(),
        "required": data.required,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.schema_keys.insert_one(key_doc)
    del key_doc["_id"]
    return key_doc

@api_router.delete("/schema/keys/{key_id}")
async def delete_schema_key(key_id: str, user=Depends(require_role("DEVELOPER"))):
    result = await db.schema_keys.delete_one({"id": key_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Key not found")
    return {"message": "Key deleted"}

# ── PDF Generation ──────────────────────────────────────────────────────

@api_router.get("/orders/{order_id}/gary-po")
async def generate_gary_po(order_id: str, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    client_user = await db.users.find_one({"id": order["client_id"]}, {"_id": 0, "password": 0})
    account_code = client_user.get("account_code", "N/A") if client_user else "N/A"
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=20*mm, bottomMargin=20*mm)
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle('Title', parent=styles['Title'], fontSize=18, textColor=colors.black, alignment=TA_LEFT)
    elements = []
    elements.append(Paragraph("GARY ERP — PURCHASE ORDER", title_style))
    elements.append(Spacer(1, 5*mm))
    elements.append(HRFlowable(width="100%", thickness=2, color=colors.black))
    elements.append(Spacer(1, 5*mm))
    
    info_data = [
        ["PO Number:", order["po_number"], "Account Code:", account_code],
        ["Client:", order["client_name"], "Date:", order["created_at"][:10]],
        ["Status:", order["status"], "Total Units:", str(order["total_units"])]
    ]
    info_table = Table(info_data, colWidths=[80, 150, 80, 150])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 8*mm))
    
    header_row = ["Item SKU (Gary ID)", "Product", "Bin Loc"] + SIZES + ["Total"]
    table_data = [header_row]
    
    for item in order["items"]:
        row = [
            item.get("gary_id", ""),
            item["product_title"][:30],
            item.get("bin_location", "")
        ]
        item_total = 0
        for size in SIZES:
            qty = item["sizes"].get(size, 0)
            item_total += qty
            row.append(str(qty) if qty > 0 else "")
        row.append(str(item_total))
        table_data.append(row)
    
    col_widths = [70, 100, 50] + [35]*7 + [40]
    table = Table(table_data, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.black),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('ALIGN', (3, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.Color(0.95, 0.95, 0.95)]),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(table)
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="gary_po_{order["po_number"]}.pdf"'}
    )

@api_router.get("/orders/{order_id}/pick-sheet")
async def generate_pick_sheet(order_id: str, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    sorted_items = sorted(order["items"], key=lambda x: x.get("bin_location", "ZZZ"))
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=15*mm, bottomMargin=15*mm)
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle('Title', parent=styles['Title'], fontSize=22, textColor=colors.black, alignment=TA_CENTER, spaceAfter=3*mm)
    subtitle_style = ParagraphStyle('Sub', parent=styles['Normal'], fontSize=12, alignment=TA_CENTER, textColor=colors.grey)
    
    elements = []
    elements.append(Paragraph("WAREHOUSE PICK SHEET", title_style))
    elements.append(Paragraph(f"PO: {order['po_number']}  |  Client: {order['client_name']}  |  Date: {order['created_at'][:10]}", subtitle_style))
    elements.append(Spacer(1, 5*mm))
    elements.append(HRFlowable(width="100%", thickness=3, color=colors.black))
    elements.append(Spacer(1, 5*mm))
    
    header_row = ["BIN", "PRODUCT", "GARY ID"] + SIZES + ["STYLE TOTAL", "PICKED"]
    table_data = [header_row]
    
    for item in sorted_items:
        row = [
            item.get("bin_location", "—"),
            item["product_title"][:25],
            item.get("gary_id", "")
        ]
        style_total = 0
        for size in SIZES:
            qty = item["sizes"].get(size, 0)
            style_total += qty
            row.append(str(qty) if qty > 0 else "—")
        row.append(str(style_total))
        row.append("[ ]")
        table_data.append(row)
    
    col_widths = [55, 110, 60] + [40]*7 + [55, 40]
    table = Table(table_data, colWidths=col_widths)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.black),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.Color(0.92, 0.92, 0.92)]),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(table)
    
    elements.append(Spacer(1, 8*mm))
    elements.append(HRFlowable(width="100%", thickness=2, color=colors.black))
    elements.append(Spacer(1, 3*mm))
    elements.append(Paragraph("TOTAL UNITS PER STYLE SUMMARY", ParagraphStyle('SumTitle', parent=styles['Heading2'], fontSize=14, textColor=colors.black)))
    elements.append(Spacer(1, 3*mm))
    
    summary_header = ["Product", "Style Total"]
    summary_data = [summary_header]
    grand_total = 0
    for item in sorted_items:
        style_total = sum(item["sizes"].values())
        grand_total += style_total
        summary_data.append([item["product_title"], str(style_total)])
    summary_data.append(["GRAND TOTAL", str(grand_total)])
    
    sum_table = Table(summary_data, colWidths=[300, 100])
    sum_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.black),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('BACKGROUND', (0, -1), (-1, -1), colors.Color(0.9, 0.9, 0.9)),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
    ]))
    elements.append(sum_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="pick_sheet_{order["po_number"]}.pdf"'}
    )

@api_router.get("/orders/{order_id}/gary-csv")
async def generate_gary_csv(order_id: str, user=Depends(require_role("ADMIN", "DEVELOPER"))):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    client_user = await db.users.find_one({"id": order["client_id"]}, {"_id": 0, "password": 0})
    account_code = client_user.get("account_code", "N/A") if client_user else "N/A"
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Customer Account Code", "PO Number", "Item SKU", "Size", "Quantity"])
    
    for item in order["items"]:
        for size in SIZES:
            qty = item["sizes"].get(size, 0)
            if qty > 0:
                writer.writerow([account_code, order["po_number"], item.get("gary_id", ""), size, qty])
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="gary_po_{order["po_number"]}.csv"'}
    )

# ── Seed Data ───────────────────────────────────────────────────────────

@api_router.post("/seed")
async def seed_database():
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"message": f"Database already seeded with {existing} products"}
    
    mock_products = [
        {"title": "Brunswick Zebras Home Jersey", "image": "https://images.unsplash.com/photo-1580089595767-98745d7025c5?w=400", "base_price": 85.00, "gary_id": "BZ-HJ-001", "bin_location": "A1-01", "metadata": {"season": "2026", "sport": "football"}},
        {"title": "Brunswick Zebras Away Jersey", "image": "https://images.unsplash.com/photo-1624456735729-03594a40c5fb?w=400", "base_price": 85.00, "gary_id": "BZ-AJ-002", "bin_location": "A1-02", "metadata": {"season": "2026", "sport": "football"}},
        {"title": "Training Polo - Black", "image": "https://images.unsplash.com/photo-1625910513413-5fc36e0fd5d0?w=400", "base_price": 55.00, "gary_id": "BZ-TP-003", "bin_location": "A2-01", "metadata": {"season": "2026", "sport": "training"}},
        {"title": "Training Shorts - Black", "image": "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=400", "base_price": 40.00, "gary_id": "BZ-TS-004", "bin_location": "A2-02", "metadata": {"season": "2026", "sport": "training"}},
        {"title": "Club Hoodie - Charcoal", "image": "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400", "base_price": 95.00, "gary_id": "BZ-CH-005", "bin_location": "B1-01", "metadata": {"season": "2026", "sport": "casual"}},
        {"title": "Match Day Socks - Striped", "image": "https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?w=400", "base_price": 18.00, "gary_id": "BZ-MS-006", "bin_location": "C1-01", "metadata": {"season": "2026", "sport": "football"}},
        {"title": "Rain Jacket - Navy", "image": "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400", "base_price": 120.00, "gary_id": "BZ-RJ-007", "bin_location": "B1-02", "metadata": {"season": "2026", "sport": "outerwear"}},
        {"title": "Compression Tights", "image": "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=400", "base_price": 60.00, "gary_id": "BZ-CT-008", "bin_location": "A3-01", "metadata": {"season": "2026", "sport": "training"}},
        {"title": "Travel Tracksuit Top", "image": "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400", "base_price": 110.00, "gary_id": "BZ-TT-009", "bin_location": "B2-01", "metadata": {"season": "2026", "sport": "travel"}},
        {"title": "Travel Tracksuit Pants", "image": "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=400", "base_price": 90.00, "gary_id": "BZ-TP-010", "bin_location": "B2-02", "metadata": {"season": "2026", "sport": "travel"}},
    ]
    
    for p in mock_products:
        p["id"] = str(uuid.uuid4())
        p["sizes"] = SIZES
        p["created_at"] = datetime.now(timezone.utc).isoformat()
        await db.products.insert_one(p)
    
    # Seed default schema keys
    default_keys = [
        {"id": str(uuid.uuid4()), "key_name": "season", "key_type": "text", "label": "Season", "required": False, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "key_name": "sport", "key_type": "text", "label": "Sport Category", "required": False, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    existing_keys = await db.schema_keys.count_documents({})
    if existing_keys == 0:
        for k in default_keys:
            await db.schema_keys.insert_one(k)
    
    # Seed demo users
    demo_users = [
        {"email": "client@kappa.com", "password": "client123", "name": "Brunswick Zebras FC", "role": "CLIENT", "account_code": "BZ-2026"},
        {"email": "admin@kappa.com", "password": "admin123", "name": "Kappa Admin", "role": "ADMIN", "account_code": "KAPPA-ADM"},
        {"email": "dev@kappa.com", "password": "dev123", "name": "System Developer", "role": "DEVELOPER", "account_code": "KAPPA-DEV"},
    ]
    existing_users = await db.users.count_documents({})
    if existing_users == 0:
        for u in demo_users:
            u["id"] = str(uuid.uuid4())
            u["password"] = hash_password(u["password"])
            u["created_at"] = datetime.now(timezone.utc).isoformat()
            await db.users.insert_one(u)
    
    return {"message": f"Seeded {len(mock_products)} products, {len(default_keys)} schema keys, {len(demo_users)} demo users"}

# ── Dashboard Stats ─────────────────────────────────────────────────────

@api_router.get("/stats")
async def get_stats(user=Depends(auth_dependency)):
    product_count = await db.products.count_documents({})
    order_count = await db.orders.count_documents({})
    pending_count = await db.orders.count_documents({"status": "PENDING"})
    total_units = 0
    orders = await db.orders.find({}, {"_id": 0, "total_units": 1}).to_list(1000)
    for o in orders:
        total_units += o.get("total_units", 0)
    return {
        "products": product_count,
        "orders": order_count,
        "pending_orders": pending_count,
        "total_units": total_units
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
