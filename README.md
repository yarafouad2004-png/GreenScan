# GreenScan — Full-stack graduation project

GreenScan is a React + FastAPI application for scanning product barcodes/QR codes and exploring available product and sustainability evidence.

## Current capabilities
- React/Vite frontend with camera scanning (barcode + QR) and manual code entry.
- FastAPI backend with a local SQLite demo catalogue.
- Local demo product reports and side-by-side comparison.
- External barcode lookup through the Open Facts universal product endpoint (`product_type=all`), which can route to Open Food Facts, Open Products Facts, Open Beauty Facts, or Open Pet Food Facts.
- Evidence-aware external reports: product identity, available packaging fields, source links, and database labels are shown separately from GreenScan scoring.
- Missing CO2, water, energy, and material-composition values remain unavailable; they are never filled with invented estimates.

> **Important:** Local demo product records and all demo sustainability values/scores are synthetic. External Open Facts records are community-contributed and may be incomplete. A database label is not independent verification. The current app deliberately does not calculate a GreenScan score for external products because product-specific lifecycle evidence and comparable category benchmarks are not yet implemented.

## Requirements
- Python 3.10+
- Node.js 18+
- npm
- A webcam and browser camera permission for scanning (manual code entry also works)

## 1. Start the backend

```bash
cd greenscan/backend
python -m venv .venv
```

Windows PowerShell:
```powershell
.venv\Scripts\Activate.ps1
```

Windows CMD:
```cmd
.venv\Scripts\activate.bat
```

macOS/Linux:
```bash
source .venv/bin/activate
```

Install and run:
```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs: `http://localhost:8000/docs`

## 2. Start the frontend

Open a second terminal:
```bash
cd greenscan/frontend
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## Demo barcodes
- `5901234123457` — Recycled Everyday Backpack (synthetic demo record)
- `4006381333931` — Reusable Steel Bottle (synthetic demo record)
- `5012345678900` — Modular Storage Shelf (synthetic demo record)

## API endpoints
- `GET /api/health` — health check and API version
- `GET /api/products` — list local demo products
- `GET /api/products?q=steel` — search local demo products
- `GET /api/products/{barcode}` — local product lookup first, then external Open Facts lookup
- `GET /api/products/{barcode}?external_lookup=false` — local-only lookup
- `POST /api/compare` — compare 2–3 products from the local demo catalogue

## External product data
The backend calls the Open Facts v3 universal barcode endpoint with `product_type=all` and follows redirects to the appropriate database. It sends a GreenScan User-Agent. The Open Facts documentation describes the universal lookup and the different databases: https://openfoodfacts.github.io/openfoodfacts-server/api/tutorials/scanning-cosmetics-pet-food-and-other-products/.

Open Facts data is community-contributed. The current adapter maps only selected source fields. Packaging composition is not treated as product composition, and environmental database indicators are not presented as a GreenScan score. The source page link and attribution/license note are included in external reports. Review the Open Facts terms and ODbL obligations before deployment or redistribution.

## Project structure
```text
greenscan/
├── README.md
├── backend/
│   ├── main.py
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        └── styles.css
```

## Next milestones
1. Add product-specific evidence records from official brand reports, product declarations, and certifications.
2. Store provenance per metric: source URL, publication date, product variant, lifecycle boundary, unit, measured/estimated status, and reviewer.
3. Define category-specific normalization and scoring methodology before calculating scores.
4. Add admin review workflows for environmental claims and user-submitted product records.
5. Add durable caching/rate-limit handling and move from SQLite to PostgreSQL for deployment.
