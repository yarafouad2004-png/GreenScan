import React, { useEffect, useMemo, useState } from 'react';
import { Leaf, ScanLine, ArrowRight, Menu, X, Search, Recycle, Droplets, Cloud, Zap, ShieldCheck, ChevronRight, Package, BarChart3, CircleHelp, Camera, Keyboard, CheckCircle2, AlertTriangle, ExternalLink, Scale, Sprout, Globe2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const COLORS = ['#25865b','#a8c9ae','#e3c98c','#d8e2d7'];

function App(){
  const [page,setPage] = useState('home');
  const [menuOpen,setMenuOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [product,setProduct] = useState(null);
  const [products,setProducts] = useState([]);
  const [scanValue,setScanValue] = useState('');
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState('');
  const [scannerOn,setScannerOn] = useState(false);
  const [compare,setCompare] = useState([]);
  const [compareCode,setCompareCode] = useState('');
  const [compareLoading,setCompareLoading] = useState(false);
  const [compareError,setCompareError] = useState('');

  useEffect(()=>{ fetch(`${API}/api/products`).then(r=>r.json()).then(setProducts).catch(()=>{}); },[]);
  useEffect(()=>{
    if(page!=='scan' || !scannerOn) return;
    let scanner;
    let cancelled=false;
    import('html5-qrcode').then(({Html5Qrcode})=>{
      if(cancelled) return;
      scanner = new Html5Qrcode('reader');
      scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:250,height:180}}, async decoded=>{
        setScanValue(decoded); setScannerOn(false);
        try{await scanner.stop();}catch{}
        lookupProduct(decoded);
      },()=>{}).catch(()=>setError('Camera access was not available. Check browser permissions or enter the code manually.'));
    });
    return ()=>{cancelled=true; if(scanner?.isScanning) scanner.stop().catch(()=>{});};
  },[page,scannerOn]);

  function normalizeProductCode(raw){
    const value=String(raw||'').trim();
    if(!value) return '';
    // Support plain GTIN barcodes, GS1 AI (01) payloads, and common GS1 Digital Link URLs.
    const aiMatch=value.match(/(?:^|\b)01(\d{14})(?:\b|$)/);
    if(aiMatch) return aiMatch[1].replace(/^0+/, '') || aiMatch[1];
    try{
      const url=new URL(value);
      const pathMatch=url.pathname.match(/(?:^|\/)01?\/?(\d{8,14})(?:\/|$)/);
      if(pathMatch) return pathMatch[1];
    }catch{}
    const digits=value.replace(/\D/g,'');
    return digits.length>=8 && digits.length<=14 ? digits : value;
  }
  async function lookupProduct(code){
    const clean=normalizeProductCode(code); if(!clean) return;
    setLoading(true);setError('');
    try{const res=await fetch(`${API}/api/products/${encodeURIComponent(clean)}`);const data=await res.json();if(!res.ok)throw new Error(data.detail||'Product not found.');setProduct(data);setPage('report');setScannerOn(false);}
    catch(e){setError(e.message);setPage('scan');}
    finally{setLoading(false);}
  }
  function go(p){setPage(p);setMenuOpen(false);setError('');if(p!=='scan')setScannerOn(false);window.scrollTo({top:0,behavior:'smooth'});}
  const filtered=useMemo(()=>products.filter(p=>(p.name+' '+p.brand+' '+p.category).toLowerCase().includes(query.toLowerCase())),[products,query]);
  function toggleCompare(p){setCompare(old=>old.some(x=>x.barcode===p.barcode)?old.filter(x=>x.barcode!==p.barcode):old.length<3?[...old,p]:old);}
  async function addCompareByCode(raw){
    const clean=normalizeProductCode(raw);
    if(!clean){setCompareError('Enter a barcode or QR code first.');return;}
    if(compare.some(p=>p.barcode===clean)){setCompareError('This product is already in your comparison.');return;}
    if(compare.length>=3){setCompareError('You can compare up to three products at a time. Remove one product to add another.');return;}
    setCompareLoading(true);setCompareError('');
    try{
      const res=await fetch(`${API}/api/products/${encodeURIComponent(clean)}`);
      const data=await res.json();
      if(!res.ok)throw new Error(data.detail||'Product could not be found.');
      setCompare(old=>old.some(p=>p.barcode===data.barcode)?old:[...old,data]);
      setCompareCode('');
    }catch(e){setCompareError(e.message||'Could not add this product.');}
    finally{setCompareLoading(false);}
  }

  return <div className="app-shell">
    <header className="topbar"><div className="nav-wrap">
      <button className="brand" onClick={()=>go('home')}><span className="brand-mark"><Leaf size={21}/></span><span>green<span className="brand-light">scan</span><small>MAKE EVERY CHOICE COUNT</small></span></button>
      <nav className={menuOpen?'nav-links open':'nav-links'}><button className={page==='home'?'active':''} onClick={()=>go('home')}>Home</button><button className={page==='scan'?'active':''} onClick={()=>go('scan')}>Scan product</button><button className={page==='explore'?'active':''} onClick={()=>go('explore')}>Explore</button><button className={page==='compare'?'active':''} onClick={()=>go('compare')}>Compare</button><button className="nav-cta" onClick={()=>go('scan')}><ScanLine size={16}/> Start scanning</button></nav>
      <button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen?<X/>:<Menu/>}</button>
    </div></header>

    {page==='home'&&<>
      <main>
        <section className="hero container"><div className="hero-copy"><div className="eyebrow"><span className="pulse-dot"/> YOUR GUIDE TO CONSCIOUS CONSUMPTION</div><h1>Know what you buy.<br/><em>Change what</em> comes next.</h1><p className="hero-lead">Every product has an impact. Scan its barcode or QR code to explore materials, carbon footprint, and the evidence behind its green claims.</p><div className="hero-actions"><button className="btn-primary" onClick={()=>go('scan')}><ScanLine size={18}/> Scan a product <ArrowRight size={17}/></button><button className="btn-secondary" onClick={()=>go('explore')}>Explore products <ChevronRight size={17}/></button></div><div className="hero-proof"><div className="proof-icon"><ShieldCheck size={18}/></div><span><b>Evidence over assumptions</b><small>Clear sources. Honest data gaps. No greenwashing.</small></span></div></div>
          <div className="hero-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="hero-leaf"><img src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1000" alt="Sunlight on green leaves"/></div><div className="floating-card score-float"><span className="float-icon"><Leaf size={16}/></span><span><b>Impact, made visible</b><small>Understand the full picture</small></span><ChevronRight size={17}/></div><div className="floating-card scan-float"><ScanLine size={20}/><span><b>Scan to discover</b><small>Barcode · QR code</small></span></div><div className="art-caption">SMALLER FOOTPRINT. BIGGER PICTURE.</div></div>
        </section>
        <section className="trust-strip"><div className="container trust-inner"><span>BUILT AROUND TRANSPARENCY</span><div><ShieldCheck size={17}/> Evidence-led insights</div><div><Globe2 size={17}/> Product lifecycle thinking</div><div><Recycle size={17}/> Circularity awareness</div></div></section>
        <section className="section container"><div className="section-heading"><div><div className="eyebrow">A CLEARER WAY TO CHOOSE</div><h2>From barcode to <em>better choices.</em></h2></div><p>GreenScan turns complex environmental information into simple, useful product insights.</p></div><div className="steps-grid"><Step n="01" icon={<ScanLine/>} title="Scan any product" text="Use your camera to scan a product barcode or QR code, or enter its code manually."/><Step n="02" icon={<BarChart3/>} title="Understand its impact" text="Explore material composition, carbon emissions, water use, and energy indicators."/><Step n="03" icon={<ShieldCheck/>} title="Check the claims" text="See which environmental claims have evidence, which need review, and what is unknown."/></div></section>
        <section className="feature-band"><div className="container feature-inner"><div><div className="eyebrow light">MORE THAN A GREEN LABEL</div><h2>Look beyond the<br/><em>eco-friendly</em> promise.</h2><p>Marketing language can be confusing. GreenScan separates product facts, estimates, and unsupported claims so you can make an informed decision.</p><button className="btn-light" onClick={()=>go('scan')}>Explore a product report <ArrowRight size={17}/></button></div><div className="feature-checks"><Feature icon={<CheckCircle2/>} title="Evidence status" text="Understand where each claim comes from."/><Feature icon={<Scale/>} title="Fair comparisons" text="Compare products using consistent indicators."/><Feature icon={<CircleHelp/>} title="Honest data gaps" text="Missing information is never treated as zero impact."/></div></div></section>
        <section className="section container"><div className="section-heading"><div><div className="eyebrow">TRY THE DEMO</div><h2>Explore the <em>product library.</em></h2></div><button className="text-link" onClick={()=>go('explore')}>View all products <ArrowRight size={16}/></button></div><div className="product-grid">{products.slice(0,3).map(p=><ProductCard key={p.barcode} p={p} onOpen={()=>lookupProduct(p.barcode)} onCompare={()=>toggleCompare(p)} selected={compare.some(x=>x.barcode===p.barcode)}/>)}</div></section>
      </main>
    </>}

    {page==='scan'&&<main className="page-main container"><PageIntro eyebrow="PRODUCT LOOKUP" title={<>Let's find its <em>footprint.</em></>} text="Scan a product barcode or QR code, or enter the product code below to view its GreenScan report."/><div className="scan-layout"><div className="scanner-panel"><div className="panel-top"><span className="panel-icon"><ScanLine/></span><div><h3>Scan with your camera</h3><p>Position the barcode or QR code inside the frame.</p></div><span className="live-pill"><i/> CAMERA</span></div><div className="camera-stage">{scannerOn?<div id="reader" className="reader"/>:<div className="camera-placeholder"><div className="scan-frame"><span/><span/><span/><span/><ScanLine size={44}/></div><p>Camera preview will appear here</p><small>Your browser will ask for camera permission.</small></div>}</div><button className={scannerOn?'btn-stop':'btn-primary full-btn'} onClick={()=>{setError('');setScannerOn(!scannerOn)}}>{scannerOn?<><X size={17}/> Stop camera</>:<><Camera size={17}/> Enable camera scanner</>}</button><div className="privacy-note"><ShieldCheck size={15}/> Camera is used only to read the code in this browser.</div></div><div className="manual-panel"><div className="eyebrow">ALTERNATIVE METHOD</div><h3>Enter a product code</h3><p>Type the barcode number or a product code from a QR link.</p><form onSubmit={e=>{e.preventDefault();lookupProduct(scanValue)}}><label htmlFor="product-code">Barcode / QR content</label><div className="input-wrap"><Keyboard size={18}/><input id="product-code" value={scanValue} onChange={e=>setScanValue(e.target.value)} placeholder="e.g. 5901234123457"/></div><button className="btn-primary full-btn" disabled={!scanValue.trim()||loading}>{loading?'Searching...':'Find product'} <ArrowRight size={17}/></button></form><div className="demo-codes"><b>Try a demo barcode</b>{['5901234123457','4006381333931','5012345678900'].map(c=><button key={c} onClick={()=>{setScanValue(c);lookupProduct(c)}}>{c}<ArrowRight size={14}/></button>)}</div>{error&&<div className="error-box"><AlertTriangle size={17}/><span>{error}</span></div>}</div></div></main>}

    {page==='report'&&product&&<ReportView product={product} onScanAnother={()=>go('scan')} onCompare={()=>go('compare')} onToggleCompare={()=>toggleCompare(product)} isCompared={compare.some(x=>x.barcode===product.barcode)}/> }

    {page==='explore'&&<main className="page-main container"><PageIntro eyebrow="PRODUCT LIBRARY" title={<>Discover products. <em>Think deeper.</em></>} text="Browse the starter dataset and open a product report. These records are for interface testing only."/><div className="explore-toolbar"><div className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products, brands or categories..."/></div><span>{filtered.length} demo products</span></div><div className="product-grid">{filtered.map(p=><ProductCard key={p.barcode} p={p} onOpen={()=>lookupProduct(p.barcode)} onCompare={()=>toggleCompare(p)} selected={compare.some(x=>x.barcode===p.barcode)}/>)}</div>{filtered.length===0&&<div className="empty-state">No matching products. Try another search.</div>}</main>}

    {page==='compare'&&<main className="page-main container"><PageIntro eyebrow="SIDE-BY-SIDE ANALYSIS" title={<>Choose with <em>context.</em></>} text="Add products by barcode or QR code, or choose from the demo library. Compare two or three products at a time."/><div className="manual-panel compare-add-panel"><div className="eyebrow">ADD YOUR OWN PRODUCT</div><h3>Enter a barcode or QR code</h3><form onSubmit={e=>{e.preventDefault();addCompareByCode(compareCode)}}><div className="input-wrap"><Keyboard size={18}/><input value={compareCode} onChange={e=>setCompareCode(e.target.value)} placeholder="Enter product barcode or QR content"/></div><button className="btn-primary" disabled={!compareCode.trim()||compareLoading||compare.length>=3}>{compareLoading?'Looking up...':'Add product to comparison'} <ArrowRight size={17}/></button></form>{compareError&&<div className="error-box"><AlertTriangle size={17}/><span>{compareError}</span></div>}<p className="fine-print">Products are looked up using GreenScan's local demo catalogue and connected Open Facts databases. External records may have missing sustainability indicators.</p></div><h3 className="compare-library-title">Or choose from the demo library</h3><div className="compare-select-grid">{products.map(p=><button key={p.barcode} className={compare.some(x=>x.barcode===p.barcode)?'compare-pick selected':'compare-pick'} onClick={()=>toggleCompare(p)} disabled={!compare.some(x=>x.barcode===p.barcode)&&compare.length>=3}><img src={p.image_url} alt=""/><span><b>{p.name}</b><small>{p.brand} · {p.category}</small></span><span className="pick-check">{compare.some(x=>x.barcode===p.barcode)?'✓':'+'}</span></button>)}</div>{compare.length>0&&<div className="selected-compare-list"><b>Selected products ({compare.length}/3)</b>{compare.map(p=><div key={p.barcode}><span>{p.name} <small>({p.barcode})</small></span><button onClick={()=>toggleCompare(p)}>Remove</button></div>)}</div>}{compare.length>=2?<div className="report-card comparison"><CardTitle title="Product comparison" sub="Available values only. Missing data is shown as unavailable, not zero."/><div className="comparison-table"><div className="comparison-row header" style={{gridTemplateColumns:`1.15fr repeat(${compare.length}, minmax(100px, 1fr))`}}><span>Indicator</span>{compare.map(p=><b key={p.barcode}>{p.name}</b>)}</div>{[['GreenScan score',p=>p.score==null?'Not available':`${p.score}/100`],['Recycled content',p=>p.recycled_pct==null?'Not available':`${p.recycled_pct}%`],['Plastic content',p=>p.plastic_pct==null?'Not available':`${p.plastic_pct}%`],['Metal content',p=>p.metal_pct==null?'Not available':`${p.metal_pct}%`],['Carbon footprint',p=>p.co2==null?'Not available':`${p.co2} kg CO₂e`],['Water footprint',p=>p.water==null?'Not available':`${Number(p.water).toLocaleString()} L`],['Energy use',p=>p.energy==null?'Not available':`${p.energy} kWh`],['Data completeness',p=>p.data_completeness==null?'Not available':`${p.data_completeness}%`]].map(([label,fn])=><div className="comparison-row" key={label} style={{gridTemplateColumns:`1.15fr repeat(${compare.length}, minmax(100px, 1fr))`}}><span>{label}</span>{compare.map(p=><strong key={p.barcode}>{fn(p)}</strong>)}</div>)}</div><p className="fine-print">Only compare like-for-like products with the same functional unit and lifecycle boundary. Demo values are illustrative; external product records may not include product-specific lifecycle data.</p></div>:<div className="empty-state"><Scale size={28}/><b>Select at least two products</b><span>Add products by barcode or select them from the demo library. Up to three at a time.</span></div>}</main>}

    <footer className="footer"><div className="container footer-inner"><div className="footer-brand"><span className="brand-mark"><Leaf size={19}/></span><b>green<span>scan</span></b><p>Understand the impact.<br/>Make a more informed choice.</p></div><div className="footer-note"><b>Transparency first.</b><p>GreenScan is an educational graduation-project prototype. Demo figures are illustrative, not verified product claims or lifecycle assessments.</p><span>© 2026 GreenScan · Graduation Project</span></div><button className="back-top" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>Back to top ↑</button></div></footer>
  </div>
}
function ReportView({product,onScanAnother,onCompare,onToggleCompare,isCompared}){
  const isDemo=product.data_origin==='demo' || product.record_type==='demo';
  const hasScore=typeof product.score==='number' && Number.isFinite(product.score);
  const materials=Array.isArray(product.materials)?product.materials:[];
  const packaging=Array.isArray(product.packaging)?product.packaging:[];
  const metrics=Array.isArray(product.metrics)?product.metrics:[];
  const claims=Array.isArray(product.claims)?product.claims:[];
  const sources=Array.isArray(product.sources)?product.sources:[];
  return <main className="page-main container">
    <button className="back-link" onClick={onScanAnother}>← Scan another product</button>
    <div className="report-head"><div><div className="eyebrow">PRODUCT SUSTAINABILITY REPORT</div><h1>{product.name}</h1><p>{product.brand} <span>·</span> {product.category}</p><div className="code-label">GTIN / Barcode: {product.barcode}</div></div><div className="report-actions"><span className="demo-tag">{isDemo?'DEMO RECORD':'EXTERNAL PRODUCT RECORD'}</span><button className="btn-secondary" onClick={onToggleCompare}><Scale size={16}/>{isCompared?'Added to compare':'Add to compare'}</button></div></div>
    <div className="report-grid"><div className="report-main">
      <div className="report-overview">{product.image_url?<img src={product.image_url} alt={product.name}/>:<div className="product-image-fallback"><Package size={34}/></div>}<div className="score-block"><div className="eyebrow">GREENSCAN SCORE</div>{hasScore?<><div className="score-number">{product.score}<small>/100</small></div><b>{product.score>=80?'Promising profile':product.score>=65?'Room to improve':'More data needed'}</b></>:<><div className="score-number score-unavailable">Not rated</div><b>Insufficient verified lifecycle data</b></>}<p>{product.score_status || (isDemo?'Illustrative demo score.':'GreenScan does not calculate a score when required product-specific evidence is missing.')}</p></div></div>
      {materials.length>0?<div className="report-card"><CardTitle title="Material composition" sub="Product-level composition supplied by this record"/><div className="material-layout"><div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={materials} dataKey="percentage" nameKey="name" innerRadius={54} outerRadius={78} paddingAngle={3}>{materials.map((m,i)=><Cell key={m.name} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip formatter={v=>`${v}%`}/></PieChart></ResponsiveContainer></div><div className="material-legend">{materials.map((m,i)=><div className="legend-row" key={m.name}><i style={{background:COLORS[i%COLORS.length]}}/><span>{m.name}</span><b>{m.percentage}%</b></div>)}</div></div></div>:<div className="report-card"><CardTitle title="Material composition" sub="Product material percentages are not available"/><p className="empty-data-note">The barcode database does not provide a verified product-level breakdown of plastic, metal, textiles, or other materials. GreenScan will not infer percentages from the product name or image.</p></div>}
      {packaging.length>0&&<div className="report-card"><CardTitle title="Packaging information" sub="Packaging data is separate from the product itself"/>{packaging.map((item,i)=><div className="claim" key={i}><strong>{item.name}</strong><p>{item.weight_g!=null?`${item.weight_g} g · `:''}{item.weight_status || 'Weight not specified'}{item.recycling?` · Recycling: ${item.recycling}`:''}</p></div>)}</div>}
      <div className="report-card"><CardTitle title="Environmental indicators" sub="Only values explicitly present in the connected source are shown"/>{metrics.length>0?<div className="metric-grid">{metrics.map((m,i)=><Metric key={m.name} icon={[<Cloud/>,<Droplets/>,<Zap/>][i%3]} name={m.name} value={m.value} unit={m.unit} status={m.status}/>)}</div>:<p className="empty-data-note">No product-specific CO₂, water, or energy figures were found in the connected record. Missing values do not mean zero impact.</p>}</div>
      <div className="report-card"><CardTitle title="Data coverage" sub="Coverage is not a sustainability rating"/><div className="completeness"><div><b>Available field coverage</b><strong>{product.data_completeness ?? 0}%</strong></div><div className="progress"><span style={{width:`${product.data_completeness ?? 0}%`}}/></div><small>This indicates how many selected identification and evidence fields are populated. It does not indicate how sustainable the product is.</small></div></div>
    </div><aside className="report-side"><div className="report-card claims-card"><CardTitle title="Green marketing check" sub="Database labels are not proof by themselves"/>{claims.length?claims.map((c,i)=><div className="claim" key={i}><div className="claim-status"><ShieldCheck size={17}/><b>{c.status}</b></div><strong>{c.claim}</strong><p>{c.detail}</p></div>):<p className="empty-data-note">No environmental claims with supporting evidence were found. This is not proof that the brand has no sustainability initiatives.</p>}</div>
      <div className="report-card source-card"><CardTitle title="Data sources" sub="Traceability and attribution"/>{sources.map((source,i)=><div className="source-item" key={i}><ExternalLink size={15}/><span>{source.url?<a href={source.url} target="_blank" rel="noreferrer">{source.name}</a>:source.name}{source.note?` — ${source.note}`:''}</span></div>)}{product.source_license&&<p className="fine-print">{product.source_license}</p>}<div className="demo-warning"><AlertTriangle size={17}/><span><b>{isDemo?'Illustrative demo record':'Community database record'}</b>{isDemo?'All figures are synthetic and must not be treated as real product claims.':'External records can be incomplete or community-contributed. Verify important claims against original brand reports, certificates, or product-specific lifecycle assessments.'}</span></div></div>
      <button className="btn-primary full-btn" onClick={onCompare}><Scale size={17}/> Compare products</button>
    </aside></div>
  </main>
}

function Step({n,icon,title,text}){return <div className="step-card"><div className="step-top"><span>{n}</span><div>{icon}</div></div><h3>{title}</h3><p>{text}</p></div>}
function Feature({icon,title,text}){return <div className="feature-check"><span>{icon}</span><div><b>{title}</b><p>{text}</p></div></div>}
function PageIntro({eyebrow,title,text}){return <div className="page-intro"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{text}</p></div>}
function CardTitle({title,sub}){return <div className="card-title"><div><h3>{title}</h3><p>{sub}</p></div><span className="tiny-leaf"><Leaf size={17}/></span></div>}
function Metric({icon,name,value,unit,status}){return <div className="metric-card"><span className="metric-icon">{icon}</span><span className="metric-name">{name}</span><b>{value.toLocaleString()} <small>{unit}</small></b><span className="metric-status">{status}</span></div>}
function ProductCard({p,onOpen,onCompare,selected}){return <article className="product-card"><div className="product-image"><img src={p.image_url} alt={p.name}/><span>{p.category}</span></div><div className="product-content"><div className="product-brand">{p.brand}</div><h3>{p.name}</h3><div className="product-score"><span className="mini-score">{p.score==null?'—':p.score}</span><span>{p.score==null?'Not rated':'Demo sustainability score'}</span><span className="score-bar"><i style={{width:`${p.score??0}%`}}/></span></div><div className="product-actions"><button onClick={onOpen}>View report <ArrowRight size={15}/></button><button className={selected?'selected-compare':''} onClick={onCompare}>{selected?'Selected':'Compare'} <Scale size={15}/></button></div></div></article>}

export default App;
