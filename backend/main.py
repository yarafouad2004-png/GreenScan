from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from pathlib import Path
import json
import sqlite3
import httpx

DB_PATH = Path("/tmp/greenscan.db")
OFF_API = "https://world.openfoodfacts.org/api/v3/product/{barcode}"
USER_AGENT = "GreenScan/2.0 (educational graduation project; product lookup)"

app = FastAPI(
    title="GreenScan API",
    version="2.0.0",
    description="Product identification and evidence-aware sustainability reporting API",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "https://greenscan-five.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# These records are intentionally synthetic and must remain labelled as demo data.
SEED = [
    {
        "barcode": "5901234123457", "name": "Recycled Everyday Backpack", "brand": "Northstar", "category": "Fashion & Accessories",
        "description": "A demo product record used to preview the GreenScan report experience.", "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800",
        "score": 78, "score_status": "Illustrative demo score", "plastic_pct": 35, "recycled_pct": 60, "metal_pct": 5,
        "co2": 4.8, "water": 920, "energy": 11.2, "recyclable": "Partially", "data_completeness": 72,
        "claims": [{"claim":"Contains recycled materials", "status":"Demo evidence only", "detail":"Example supplier material declaration; not a real-world claim."},{"claim":"Lower carbon footprint", "status":"Not verified", "detail":"No product-specific lifecycle assessment attached."}],
        "materials": [{"name":"Recycled polyester", "percentage":60},{"name":"Virgin polyester", "percentage":35},{"name":"Metal components", "percentage":5}],
        "packaging": [],
        "metrics": [{"name":"Carbon footprint", "value":4.8,"unit":"kg CO₂e","status":"Estimated demo value"},{"name":"Water footprint","value":920,"unit":"L","status":"Estimated demo value"},{"name":"Energy use","value":11.2,"unit":"kWh","status":"Estimated demo value"}],
        "sources": [{"name":"GreenScan demo dataset", "url": None, "note":"Illustrative values only"}],
        "data_origin": "demo", "record_type": "demo", "source_url": None, "score_available": True
    },
    {
        "barcode": "4006381333931", "name": "Reusable Steel Bottle", "brand": "TerraHome", "category": "Home & Lifestyle",
        "description": "A reusable bottle example for demonstrating material and impact indicators.", "image_url": "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800",
        "score": 84, "score_status": "Illustrative demo score", "plastic_pct": 8, "recycled_pct": 40, "metal_pct": 52,
        "co2": 3.1, "water": 610, "energy": 8.4, "recyclable": "Yes, subject to local facilities", "data_completeness": 65,
        "claims": [{"claim":"Reusable product", "status":"Demo observation", "detail":"Reusable design; actual lifetime depends on use."},{"claim":"100% sustainable", "status":"Not verified", "detail":"Broad environmental claim without supporting evidence."}],
        "materials": [{"name":"Stainless steel", "percentage":52},{"name":"Recycled polymer", "percentage":40},{"name":"Other components", "percentage":8}],
        "packaging": [],
        "metrics": [{"name":"Carbon footprint", "value":3.1,"unit":"kg CO₂e","status":"Estimated demo value"},{"name":"Water footprint","value":610,"unit":"L","status":"Estimated demo value"},{"name":"Energy use","value":8.4,"unit":"kWh","status":"Estimated demo value"}],
        "sources": [{"name":"GreenScan demo dataset", "url": None, "note":"Illustrative values only"}],
        "data_origin": "demo", "record_type": "demo", "source_url": None, "score_available": True
    },
    {
        "barcode": "5012345678900", "name": "Modular Storage Shelf", "brand": "Oak & Form", "category": "Furniture",
        "description": "A demo furniture product with a mixed-material composition.", "image_url": "https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800",
        "score": 69, "score_status": "Illustrative demo score", "plastic_pct": 12, "recycled_pct": 25, "metal_pct": 18,
        "co2": 18.6, "water": 2400, "energy": 42, "recyclable": "Partially", "data_completeness": 48,
        "claims": [{"claim":"Responsibly sourced wood", "status":"Evidence needed", "detail":"No certification document linked in this demo."}],
        "materials": [{"name":"Wood", "percentage":70},{"name":"Metal", "percentage":18},{"name":"Plastic", "percentage":12}],
        "packaging": [],
        "metrics": [{"name":"Carbon footprint", "value":18.6,"unit":"kg CO₂e","status":"Estimated demo value"},{"name":"Water footprint","value":2400,"unit":"L","status":"Estimated demo value"},{"name":"Energy use","value":42,"unit":"kWh","status":"Estimated demo value"}],
        "sources": [{"name":"GreenScan demo dataset", "url": None, "note":"Illustrative values only"}],
        "data_origin": "demo", "record_type": "demo", "source_url": None, "score_available": True
    },
]


def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with connect() as conn:
        conn.execute('''CREATE TABLE IF NOT EXISTS products (
            barcode TEXT PRIMARY KEY, name TEXT NOT NULL, brand TEXT NOT NULL, category TEXT NOT NULL,
            description TEXT, image_url TEXT, score INTEGER, score_status TEXT, plastic_pct REAL,
            recycled_pct REAL, metal_pct REAL, co2 REAL, water REAL, energy REAL, recyclable TEXT,
            data_completeness INTEGER, materials TEXT, metrics TEXT, claims TEXT, sources TEXT
        )''')
        for p in SEED:
            conn.execute('''INSERT OR IGNORE INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)''', (
                p['barcode'],p['name'],p['brand'],p['category'],p['description'],p['image_url'],p['score'],p['score_status'],p['plastic_pct'],p['recycled_pct'],p['metal_pct'],p['co2'],p['water'],p['energy'],p['recyclable'],p['data_completeness'],json.dumps(p['materials']),json.dumps(p['metrics']),json.dumps(p['claims']),json.dumps([s['name'] for s in p['sources']])
            ))


@app.on_event("startup")
def startup():
    init_db()


def serialize(row):
    if row is None:
        return None
    item = dict(row)
    for key in ("materials", "metrics", "claims", "sources"):
        item[key] = json.loads(item[key] or "[]")
    # Keep older SQLite rows compatible with the newer response contract.
    item.setdefault("packaging", [])
    item.setdefault("data_origin", "demo")
    item.setdefault("record_type", "demo")
    item.setdefault("source_url", None)
    item.setdefault("score_available", item.get("score") is not None)
    item["sources"] = [s if isinstance(s, dict) else {"name": s, "url": None, "note": "Demo source"} for s in item["sources"]]
    return item


def _clean_text(value):
    if isinstance(value, list):
        return ", ".join(str(x) for x in value if x)
    return str(value).strip() if value not in (None, "") else ""


def _number(value):
    try:
        return float(value) if value not in (None, "") else None
    except (TypeError, ValueError):
        return None


def normalize_external_product(barcode: str, payload: dict, resolved_url: str | None = None):
    """Map only fields actually supplied by the public Open Facts record."""
    product = payload.get("product") or {}
    if not product:
        return None

    name = _clean_text(product.get("product_name") or product.get("product_name_en") or product.get("generic_name"))
    brand = _clean_text(product.get("brands")) or "Brand not listed"
    category = _clean_text(product.get("categories")) or "Uncategorized"
    image_url = product.get("image_front_url") or product.get("image_url") or None
    source_host = "world.openfoodfacts.org"
    if resolved_url:
        from urllib.parse import urlparse
        source_host = urlparse(resolved_url).netloc or source_host
    source_url = f"https://{source_host}/product/{barcode}"

    packaging = []
    for item in product.get("packagings") or []:
        if not isinstance(item, dict):
            continue
        material = item.get("material") or {}
        material_name = material.get("lc_name") or material.get("id") or "Packaging material"
        weight = _number(item.get("weight_measured") or item.get("weight_specified") or item.get("weight"))
        packaging.append({
            "name": str(material_name).replace("en:", "").replace("fr:", "").replace("_", " ").title(),
            "weight_g": weight,
            "weight_status": item.get("weight_source_id") or "Not specified",
            "recycling": (item.get("recycling") or {}).get("lc_name") or (item.get("recycling") or {}).get("id"),
        })

    # Packaging composition is not the same as the product's material composition.
    materials = []
    metrics = []
    claims = []
    labels = product.get("labels") or ""
    if labels:
        claims.append({
            "claim": "Product labels: " + _clean_text(labels),
            "status": "Listed in Open Facts — review required",
            "detail": "A community-contributed label is not independent proof of an environmental claim.",
        })

    environmental_grade = product.get("environmental_score_grade")
    environmental_score = _number(product.get("environmental_score_score"))
    if environmental_grade:
        claims.append({
            "claim": f"Open Facts environmental grade: {str(environmental_grade).upper()}",
            "status": "Third-party database indicator",
            "detail": "This is the source database's environmental indicator, not a GreenScan score or a product-specific lifecycle assessment.",
        })

    # This field is explicitly reported per 100 g on some food labels; preserve that basis.
    carbon_per_100g = _number(product.get("carbon-footprint_100g") or product.get("carbon_footprint_100g"))
    if carbon_per_100g is not None:
        metrics.append({"name": "Declared carbon footprint", "value": carbon_per_100g, "unit": "g CO₂e / 100 g", "status": "Value reported on product packaging in source database"})

    completeness_fields = [name, bool(product.get("brands")), bool(product.get("categories")), bool(image_url), bool(packaging), bool(labels), bool(metrics)]
    completeness = round(sum(bool(x) for x in completeness_fields) / len(completeness_fields) * 100)
    source_name = _clean_text(product.get("product_type")) or "Open Facts product database"

    return {
        "barcode": barcode,
        "name": name or "Product name not listed",
        "brand": brand,
        "category": category,
        "description": _clean_text(product.get("generic_name") or product.get("quantity")) or "Product identified through an external product database.",
        "image_url": image_url,
        "score": None,
        "score_status": "No GreenScan score: insufficient verified lifecycle data",
        "score_available": False,
        "plastic_pct": None,
        "recycled_pct": None,
        "metal_pct": None,
        "co2": None,
        "water": None,
        "energy": None,
        "recyclable": "Not reported",
        "data_completeness": completeness,
        "materials": materials,
        "packaging": packaging,
        "metrics": metrics,
        "claims": claims,
        "sources": [{"name": source_name, "url": source_url, "note": "Community-contributed product record; field completeness varies."}],
        "data_origin": "external",
        "record_type": "external_product_record",
        "source_url": source_url,
        "external_product_type": product.get("product_type"),
        "environmental_database_grade": environmental_grade,
        "environmental_database_score": environmental_score,
        "source_license": "Open Database License (ODbL) — attribution/share-alike obligations may apply",
    }


async def lookup_open_facts(barcode: str):
    fields = ",".join([
        "code", "product_name", "product_name_en", "generic_name", "brands", "categories", "quantity",
        "image_url", "image_front_url", "product_type", "packagings", "packaging_text", "labels",
        "labels_tags", "environmental_score_grade", "environmental_score_score",
        "carbon-footprint_100g", "carbon_footprint_100g",
    ])
    url = OFF_API.format(barcode=barcode)
    try:
        async with httpx.AsyncClient(timeout=9.0, follow_redirects=True, headers={"User-Agent": USER_AGENT}) as client:
            response = await client.get(url, params={"product_type": "all", "fields": fields})
            if response.status_code == 404:
                return None
            response.raise_for_status()
            payload = response.json()
        # v3 responses may expose status as a string or an object; the product object is authoritative here.
        return normalize_external_product(barcode, payload, str(response.url))
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="The external product database is temporarily unavailable. Please try again in a moment.") from exc
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="The external product database returned an unreadable response. Please try again later.") from exc


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "GreenScan API", "version": "2.0.0"}


@app.get("/api/products")
def list_products(q: Optional[str] = Query(default=None), category: Optional[str] = None):
    with connect() as conn:
        sql = "SELECT * FROM products WHERE 1=1"
        params = []
        if q:
            sql += " AND (name LIKE ? OR brand LIKE ? OR barcode LIKE ?)"
            params += [f"%{q}%", f"%{q}%", f"%{q}%"]
        if category:
            sql += " AND category = ?"
            params.append(category)
        rows = conn.execute(sql + " ORDER BY name", params).fetchall()
        return [serialize(r) for r in rows]


@app.get("/api/products/{barcode}")
async def get_product(barcode: str, external_lookup: bool = True):
    clean_barcode = "".join(ch for ch in barcode if ch.isdigit())
    if not (8 <= len(clean_barcode) <= 14):
        raise HTTPException(status_code=400, detail="Enter a valid 8–14 digit product barcode or a QR code containing one.")

    with connect() as conn:
        row = conn.execute("SELECT * FROM products WHERE barcode = ?", (clean_barcode,)).fetchone()
    if row:
        return serialize(row)

    if external_lookup:
        external = await lookup_open_facts(clean_barcode)
        if external:
            return external

    raise HTTPException(
        status_code=404,
        detail="This barcode was not found in GreenScan or the connected Open Facts databases. No product or sustainability data was invented. You can add it to the GreenScan research queue later.",
    )


class CompareRequest(BaseModel):
    barcodes: list[str]


@app.post("/api/compare")
def compare_products(payload: CompareRequest):
    if len(payload.barcodes) < 2 or len(payload.barcodes) > 3:
        raise HTTPException(status_code=400, detail="Choose two or three products to compare.")
    with connect() as conn:
        placeholders = ",".join("?" for _ in payload.barcodes)
        rows = conn.execute(f"SELECT * FROM products WHERE barcode IN ({placeholders})", payload.barcodes).fetchall()
    found = [serialize(r) for r in rows]
    if len(found) != len(set(payload.barcodes)):
        raise HTTPException(status_code=404, detail="One or more products were not found in the local comparison catalogue.")
    return found
