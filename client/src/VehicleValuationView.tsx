import { useEffect, useState } from 'react';
import { Bot, Car, Sparkles, ArrowLeft } from 'lucide-react';

const API_URL = 'https://kibristan-test.onrender.com';

const FALLBACK_CATALOG: Record<string, Record<string, { trims: string[]; baseNewGbp: number; baseUsedGbp: number }>> = {
  'Toyota': {
    'Yaris': { trims: ['Hybrid Trend', 'Hybrid Elegance', '1.5 Passion'], baseNewGbp: 23500, baseUsedGbp: 14500 },
    'Corolla': { trims: ['1.6 Vision', '1.8 Hybrid Dream', '1.8 Hybrid Flame X-Pack'], baseNewGbp: 29500, baseUsedGbp: 16200 },
    'C-HR': { trims: ['1.8 Hybrid Flame', '1.8 Hybrid Passion', '2.0 GR Sport'], baseNewGbp: 34500, baseUsedGbp: 19800 },
    'RAV4': { trims: ['2.5 Hybrid Adventure', '2.5 Plug-in Hybrid'], baseNewGbp: 46500, baseUsedGbp: 28500 },
    'Vitz': { trims: ['1.0 F', '1.3 Jewela'], baseNewGbp: 15500, baseUsedGbp: 6900 }
  },
  'Volkswagen': {
    'Golf': { trims: ['1.0 eTSI Life', '1.4 TSI Comfortline', '1.5 eTSI R-Line', 'GTI'], baseNewGbp: 32500, baseUsedGbp: 14800 },
    'Polo': { trims: ['1.0 TSI Life', '1.0 TSI Style', 'GTI'], baseNewGbp: 25500, baseUsedGbp: 12400 },
    'Tiguan': { trims: ['1.5 eTSI Life', '1.5 eTSI R-Line', '2.0 TDI Elegance'], baseNewGbp: 42000, baseUsedGbp: 24500 },
    'Passat': { trims: ['1.5 eTSI Business', '2.0 TDI Elegance'], baseNewGbp: 39500, baseUsedGbp: 19200 },
    'Caravelle': { trims: ['2.0 TDI Comfortline 9+1', '2.0 TDI Highline'], baseNewGbp: 48500, baseUsedGbp: 26800 }
  },
  'Mercedes-Benz': {
    'A Serisi': { trims: ['A180 Style', 'A200 AMG Line'], baseNewGbp: 37500, baseUsedGbp: 18500 },
    'C Serisi': { trims: ['C180 Avantgarde', 'C200 AMG Line', 'C300e AMG'], baseNewGbp: 49500, baseUsedGbp: 23500 },
    'E Serisi': { trims: ['E200 Exclusive', 'E220d AMG Line'], baseNewGbp: 61000, baseUsedGbp: 29800 },
    'GLC': { trims: ['GLC 200 4MATIC', 'GLC 300 AMG'], baseNewGbp: 58500, baseUsedGbp: 34500 }
  },
  'BMW': {
    '1 Serisi': { trims: ['118i M Sport', '120i Sport Line'], baseNewGbp: 34000, baseUsedGbp: 15200 },
    '3 Serisi': { trims: ['320i Sport Line', '330i M Sport', '330e'], baseNewGbp: 47500, baseUsedGbp: 21500 },
    '5 Serisi': { trims: ['520i Luxury Line', '525d xDrive', '530e M Sport'], baseNewGbp: 59500, baseUsedGbp: 28400 },
    'X5': { trims: ['xDrive30d M Sport', 'xDrive45e'], baseNewGbp: 74000, baseUsedGbp: 44000 }
  },
  'Honda': {
    'Civic': { trims: ['1.5 VTEC Elegance', '2.0 e:HEV Sport'], baseNewGbp: 33500, baseUsedGbp: 16800 },
    'Fit': { trims: ['1.3 G', '1.5 Hybrid L', 'RS'], baseNewGbp: 19500, baseUsedGbp: 11200 },
    'HR-V': { trims: ['1.5 e:HEV Advance', '1.5 e:HEV Style'], baseNewGbp: 32000, baseUsedGbp: 18400 }
  },
  'Mazda': {
    'Mazda 2': { trims: ['1.5 Skyactiv-G', 'Hybrid Homura'], baseNewGbp: 21500, baseUsedGbp: 11800 },
    'Demio': { trims: ['1.3 SKYACTIV', '1.5 XD Touring'], baseNewGbp: 16500, baseUsedGbp: 6800 },
    'CX-5': { trims: ['2.0 Exclusive-Line', '2.5 Takumi'], baseNewGbp: 37500, baseUsedGbp: 21800 }
  },
  'Nissan': {
    'Qashqai': { trims: ['1.3 DIG-T Tekna', '1.5 e-POWER Platinum'], baseNewGbp: 35000, baseUsedGbp: 18200 },
    'Note': { trims: ['1.2 DIG-S', 'e-POWER X'], baseNewGbp: 17500, baseUsedGbp: 7600 }
  },
  'Audi': {
    'A3 Sedan': { trims: ['35 TFSI Advanced', '1.6 TDI Dynamic', '40 TFSI S Line'], baseNewGbp: 36500, baseUsedGbp: 18900 },
    'Q5': { trims: ['40 TDI quattro S Line', '45 TFSI'], baseNewGbp: 54500, baseUsedGbp: 31200 }
  },
  'Hyundai': {
    'Tucson': { trims: ['1.6 T-GDI Prime', '1.6 Hybrid Elite'], baseNewGbp: 36000, baseUsedGbp: 21500 },
    'i20': { trims: ['1.0 T-GDI Jump', '1.4 MPI Style'], baseNewGbp: 22500, baseUsedGbp: 12600 }
  }
};

const TRIM_MULT: Record<string, number> = {
  'GTI': 1.24, 'RS': 1.18, 'M Sport': 1.16, 'AMG Line': 1.17, 'S Line': 1.15,
  'GR Sport': 1.15, 'Platinum': 1.14, 'Takumi': 1.13, 'Elegance': 1.1, 'Exclusive': 1.12,
  'Advance': 1.1, 'Highline': 1.12, 'Style': 1.07, 'Passion': 1.08, 'Comfortline': 1.04,
  'Vision': 0.94, 'Jump': 0.93
};

function computeLocalValuation(params: {
  brand: string; model: string; trim: string; year: number; km: number; condition: string; customs: string; steering: string;
}) {
  const m = FALLBACK_CATALOG[params.brand]?.[params.model] || { trims: [], baseNewGbp: 30000, baseUsedGbp: 15000 };
  const multEntry = Object.entries(TRIM_MULT).find(([k]) => params.trim.toLowerCase().includes(k.toLowerCase()));
  const mult = multEntry ? multEntry[1] : 1.0;
  const newBase = m.baseNewGbp * mult;
  const age = Math.max(0, 2026 - (Number(params.year) || 2021));
  let est = newBase * Math.pow(0.925, Math.min(age, 18));
  est *= Math.max(0.62, Math.min(1.12, 1 - (((Number(params.km) || 55000) - 35000) / 350000)));
  if (params.customs.includes('Gümrüksüz') || params.customs.includes('Liman')) est *= 0.72;
  if (params.steering === 'Sol Direksiyon') est *= 0.94;
  if (params.condition.includes('Sıfır')) est = newBase;
  else if (params.condition.includes('Hasarlı') || params.condition.includes('Boyalı')) est *= 0.84;

  const estimatedGbp = Math.max(500, Math.round(est / 50) * 50);
  return {
    engine: 'Kıbrıstan AI Araç & Piyasa Robotu v4.0 (Yerel + API)',
    estimatedGbp,
    minGbp: Math.max(400, Math.round((estimatedGbp * 0.9) / 50) * 50),
    maxGbp: Math.round((estimatedGbp * 1.1) / 50) * 50,
    newMarketMinGbp: Math.round((newBase * 0.95) / 50) * 50,
    newMarketMaxGbp: Math.round((newBase * 1.08) / 50) * 50,
    factors: [
      `${params.brand} ${params.model} ${params.trim || 'Standart'} KKTC emsal verisi`,
      `${params.year} model (${age} yıl amortisman) ve ${Number(params.km).toLocaleString()} km`,
      `${params.customs} • ${params.steering} • ${params.condition}`
    ]
  };
}

export function VehicleValuationView({
  formatPrice,
  onBack
}: {
  formatPrice: (gbp: number) => string;
  onBack: () => void;
}) {
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [brand, setBrand] = useState('Toyota');
  const [model, setModel] = useState('Corolla');
  const [trim, setTrim] = useState('1.8 Hybrid Flame X-Pack');
  const [year, setYear] = useState(2021);
  const [km, setKm] = useState(55000);
  const [condition, setCondition] = useState('İkinci El - Temiz');
  const [customs, setCustoms] = useState('Gümrüklü');
  const [steering, setSteering] = useState('Sağ Direksiyon');
  const [result, setResult] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/vehicle-catalog`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Object.keys(data).length > 0) setCatalog(data);
      })
      .catch(() => {});
  }, []);

  const brands = Object.keys(catalog);
  const models = brand && catalog[brand] ? Object.keys(catalog[brand]) : [];
  const trims = brand && model && catalog[brand]?.[model] ? catalog[brand][model].trims : [];

  const runValuation = async () => {
    setLoading(true);
    const payload = { mainCategory: 'Vasıta', category: 'Otomobil', brand, model, trim, year, km, condition, customs, steering };
    try {
      const res = await fetch(`${API_URL}/api/ai/valuate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const d = await res.json();
        setResult(d.valuation);
        return;
      }
    } catch {}
    setResult(computeLocalValuation({ brand, model, trim, year, km, condition, customs, steering }));
    setLoading(false);
  };

  return (
    <main style={{ maxWidth: 1020, width: '100%', margin: '22px auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 20, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bot color="#1d4ed8" /> AI Araç Değerleme (2. El & Yeni Model Piyasası)
        </h1>
        <button onClick={onBack} style={{ background: '#1e293b', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: 6, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ArrowLeft size={14} /> Vitrine Dön
        </button>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700 }}>Marka</label>
          <select
            value={brand}
            onChange={(e) => {
              const b = e.target.value;
              const m = Object.keys(catalog[b] || {})[0] || '';
              setBrand(b); setModel(m); setTrim(catalog[b]?.[m]?.trims?.[0] || '');
            }}
            style={{ width: '100%', padding: 9 }}
          >
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700 }}>Model</label>
          <select
            value={model}
            onChange={(e) => {
              const m = e.target.value;
              setModel(m); setTrim(catalog[brand]?.[m]?.trims?.[0] || '');
            }}
            style={{ width: '100%', padding: 9 }}
          >
            {models.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700 }}>Paket</label>
          <select value={trim} onChange={(e) => setTrim(e.target.value)} style={{ width: '100%', padding: 9 }}>
            {trims.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div><label style={{ fontSize: 11.5, fontWeight: 700 }}>Model Yılı</label><input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ width: '100%', padding: 9 }} /></div>
        <div><label style={{ fontSize: 11.5, fontWeight: 700 }}>Kilometre</label><input type="number" value={km} onChange={(e) => setKm(Number(e.target.value))} style={{ width: '100%', padding: 9 }} /></div>
        <div><label style={{ fontSize: 11.5, fontWeight: 700 }}>Kondisyon</label><select value={condition} onChange={(e) => setCondition(e.target.value)} style={{ width: '100%', padding: 9 }}><option>İkinci El - Hatasız</option><option>İkinci El - Temiz</option><option>İkinci El - Boyalı / Hasarlı</option><option>Sıfır / 0 km</option></select></div>
        <div><label style={{ fontSize: 11.5, fontWeight: 700 }}>Gümrük</label><select value={customs} onChange={(e) => setCustoms(e.target.value)} style={{ width: '100%', padding: 9 }}><option>Gümrüklü</option><option>Gümrüksüz (Liman)</option></select></div>
        <div><label style={{ fontSize: 11.5, fontWeight: 700 }}>Direksiyon</label><select value={steering} onChange={(e) => setSteering(e.target.value)} style={{ width: '100%', padding: 9 }}><option>Sağ Direksiyon</option><option>Sol Direksiyon</option></select></div>
        <div style={{ gridColumn: '1 / -1' }}>
          <button onClick={() => { runValuation().finally(() => setLoading(false)); }} disabled={loading} style={{ background: '#1d4ed8', color: '#fff', border: 'none', padding: '12px 20px', borderRadius: 8, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={16} /> {loading ? '2. El & Yeni Piyasa Araştırılıyor...' : 'AI ile Aracı Değerle'}
          </button>
        </div>
      </div>

      {result && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          <div style={{ background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: 10, padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: 6 }}><Car size={16} /> İKİNCİ EL PİYASA TAHMİNİ</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: '8px 0' }}>{formatPrice(result.estimatedGbp)}</div>
            <div style={{ fontSize: 12.5, color: '#334155' }}>Aralık: <strong>{formatPrice(result.minGbp)} – {formatPrice(result.maxGbp)}</strong></div>
          </div>
          <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 10, padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#92400e' }}>YENİ MODEL (0 KM) PİYASA BANDI</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', margin: '8px 0' }}>{formatPrice(result.newMarketMinGbp)} – {formatPrice(result.newMarketMaxGbp)}</div>
            <ul style={{ fontSize: 12, color: '#475569', paddingLeft: 16, marginTop: 6 }}>
              {(result.factors || []).map((f: string, i: number) => <li key={i}>{f}</li>)}
            </ul>
          </div>
        </div>
      )}
    </main>
  );
}