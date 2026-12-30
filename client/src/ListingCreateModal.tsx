import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react';
import { X, Upload, Bot, Calendar, Clock, CheckCircle2, Trash2, ShieldAlert } from 'lucide-react';

const API_URL = 'https://kibristan-test.onrender.com';

const FALLBACK_CATALOG: Record<string, Record<string, { trims: string[]; baseNewGbp: number; baseUsedGbp: number; category?: string }>> = {
  'Toyota': {
    'Yaris': { trims: ['Hybrid Trend', 'Hybrid Elegance', '1.5 Passion'], baseNewGbp: 23500, baseUsedGbp: 14500, category: 'Otomobil' },
    'Corolla': { trims: ['1.6 Vision', '1.8 Hybrid Dream', '1.8 Hybrid Flame X-Pack'], baseNewGbp: 29500, baseUsedGbp: 16200, category: 'Otomobil' },
    'C-HR': { trims: ['1.8 Hybrid Flame', '1.8 Hybrid Passion', '2.0 GR Sport'], baseNewGbp: 34500, baseUsedGbp: 19800, category: 'Arazi, SUV & Pickup' },
    'RAV4': { trims: ['2.5 Hybrid Adventure', '2.5 Plug-in Hybrid'], baseNewGbp: 46500, baseUsedGbp: 28500, category: 'Arazi, SUV & Pickup' },
    'Vitz': { trims: ['1.0 F', '1.3 Jewela'], baseNewGbp: 15500, baseUsedGbp: 6900, category: 'Otomobil' }
  },
  'Volkswagen': {
    'Golf': { trims: ['1.0 eTSI Life', '1.4 TSI Comfortline', '1.5 eTSI R-Line', 'GTI'], baseNewGbp: 32500, baseUsedGbp: 14800, category: 'Otomobil' },
    'Polo': { trims: ['1.0 TSI Life', '1.0 TSI Style', 'GTI'], baseNewGbp: 25500, baseUsedGbp: 12400, category: 'Otomobil' },
    'Tiguan': { trims: ['1.5 eTSI Life', '1.5 eTSI R-Line', '2.0 TDI Elegance'], baseNewGbp: 42000, baseUsedGbp: 24500, category: 'Arazi, SUV & Pickup' },
    'Passat': { trims: ['1.5 eTSI Business', '2.0 TDI Elegance'], baseNewGbp: 39500, baseUsedGbp: 19200, category: 'Otomobil' },
    'Caravelle': { trims: ['2.0 TDI Comfortline 9+1', '2.0 TDI Highline'], baseNewGbp: 48500, baseUsedGbp: 26800, category: 'Minivan & Panelvan' }
  },
  'Mercedes-Benz': {
    'A Serisi': { trims: ['A180 Style', 'A200 AMG Line'], baseNewGbp: 37500, baseUsedGbp: 18500, category: 'Otomobil' },
    'C Serisi': { trims: ['C180 Avantgarde', 'C200 AMG Line', 'C300e AMG'], baseNewGbp: 49500, baseUsedGbp: 23500, category: 'Otomobil' },
    'E Serisi': { trims: ['E200 Exclusive', 'E220d AMG Line'], baseNewGbp: 61000, baseUsedGbp: 29800, category: 'Otomobil' },
    'GLC': { trims: ['GLC 200 4MATIC', 'GLC 300 AMG'], baseNewGbp: 58500, baseUsedGbp: 34500, category: 'Arazi, SUV & Pickup' }
  },
  'BMW': {
    '1 Serisi': { trims: ['118i M Sport', '120i Sport Line'], baseNewGbp: 34000, baseUsedGbp: 15200, category: 'Otomobil' },
    '3 Serisi': { trims: ['320i Sport Line', '330i M Sport', '330e'], baseNewGbp: 47500, baseUsedGbp: 21500, category: 'Otomobil' },
    '5 Serisi': { trims: ['520i Luxury Line', '525d xDrive', '530e M Sport'], baseNewGbp: 59500, baseUsedGbp: 28400, category: 'Otomobil' },
    'X5': { trims: ['xDrive30d M Sport', 'xDrive45e'], baseNewGbp: 74000, baseUsedGbp: 44000, category: 'Arazi, SUV & Pickup' }
  },
  'Honda': {
    'Civic': { trims: ['1.5 VTEC Elegance', '2.0 e:HEV Sport'], baseNewGbp: 33500, baseUsedGbp: 16800, category: 'Otomobil' },
    'Fit': { trims: ['1.3 G', '1.5 Hybrid L', 'RS'], baseNewGbp: 19500, baseUsedGbp: 11200, category: 'Otomobil' },
    'HR-V': { trims: ['1.5 e:HEV Advance', '1.5 e:HEV Style'], baseNewGbp: 32000, baseUsedGbp: 18400, category: 'Arazi, SUV & Pickup' }
  },
  'Mazda': {
    'Mazda 2': { trims: ['1.5 Skyactiv-G', 'Hybrid Homura'], baseNewGbp: 21500, baseUsedGbp: 11800, category: 'Otomobil' },
    'Demio': { trims: ['1.3 SKYACTIV', '1.5 XD Touring'], baseNewGbp: 16500, baseUsedGbp: 6800, category: 'Otomobil' },
    'CX-5': { trims: ['2.0 Exclusive-Line', '2.5 Takumi'], baseNewGbp: 37500, baseUsedGbp: 21800, category: 'Arazi, SUV & Pickup' }
  },
  'Nissan': {
    'Qashqai': { trims: ['1.3 DIG-T Tekna', '1.5 e-POWER Platinum'], baseNewGbp: 35000, baseUsedGbp: 18200, category: 'Arazi, SUV & Pickup' },
    'Note': { trims: ['1.2 DIG-S', 'e-POWER X'], baseNewGbp: 17500, baseUsedGbp: 7600, category: 'Otomobil' }
  },
  'Audi': {
    'A3 Sedan': { trims: ['35 TFSI Advanced', '1.6 TDI Dynamic', '40 TFSI S Line'], baseNewGbp: 36500, baseUsedGbp: 18900, category: 'Otomobil' },
    'Q5': { trims: ['40 TDI quattro S Line', '45 TFSI'], baseNewGbp: 54500, baseUsedGbp: 31200, category: 'Arazi, SUV & Pickup' }
  },
  'Hyundai': {
    'Tucson': { trims: ['1.6 T-GDI Prime', '1.6 Hybrid Elite'], baseNewGbp: 36000, baseUsedGbp: 21500, category: 'Arazi, SUV & Pickup' },
    'i20': { trims: ['1.0 T-GDI Jump', '1.4 MPI Style'], baseNewGbp: 22500, baseUsedGbp: 12600, category: 'Otomobil' }
  }
};

interface ListingCreateModalProps {
  token: string;
  userBalance?: number;
  categoryTree: { id: string; label: string; items: { name: string }[] }[];
  onClose: () => void;
  onCreated: () => void;
}

export function ListingCreateModal({ token, userBalance = 0, categoryTree, onClose, onCreated }: ListingCreateModalProps) {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [uploading, setUploading] = useState(false);
  const [valuating, setValuating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [aiValuation, setAiValuation] = useState<any | null>(null);

  const [form, setForm] = useState({
    type: 'auction' as 'auction' | 'standard',
    mainCategory: 'Vasıta',
    category: 'Otomobil',
    title: '',
    brand: 'Toyota',
    model: 'Corolla',
    trim: '1.8 Hybrid Flame X-Pack',
    district: 'Lefkoşa',
    priceGbp: 16200,
    condition: 'İkinci El - Temiz',
    year: 2021,
    km: 58000,
    fuel: 'Hybrid',
    transmission: 'Otomatik',
    steering: 'Sağ Direksiyon',
    customs: 'Gümrüklü',
    description: '',
    images: [] as string[],
    liveShowcase: {
      date: tomorrow,
      startTime: '14:00',
      endTime: '14:30',
      channel: 'Platform Canlı Yayın & WhatsApp Görüntülü',
      note: 'Tek seferlik canlı gösterim.'
    }
  });

  useEffect(() => {
    fetch(`${API_URL}/api/vehicle-catalog`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Object.keys(data).length > 0) setCatalog(data);
      })
      .catch(() => {});
  }, []);

  const brands = Object.keys(catalog);
  const models = form.brand && catalog[form.brand] ? Object.keys(catalog[form.brand]) : [];
  const trims = form.brand && form.model && catalog[form.brand]?.[form.model] ? catalog[form.brand][form.model].trims : [];

  const handleRunAiValuation = async () => {
    setValuating(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/ai/valuate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        const data = await res.json();
        setAiValuation(data.valuation);
        setValuating(false);
        return;
      }
    } catch {}
    const m = catalog[form.brand]?.[form.model] || { baseNewGbp: 30000, baseUsedGbp: 15000 };
    const age = Math.max(0, 2026 - (Number(form.year) || 2021));
    const est = Math.max(500, Math.round((m.baseNewGbp * Math.pow(0.925, Math.min(age, 18))) / 50) * 50);
    setAiValuation({
      minGbp: Math.round((est * 0.9) / 50) * 50,
      estimatedGbp: est,
      maxGbp: Math.round((est * 1.1) / 50) * 50,
      newMarketMinGbp: Math.round((m.baseNewGbp * 0.95) / 50) * 50,
      newMarketMaxGbp: Math.round((m.baseNewGbp * 1.08) / 50) * 50
    });
    setValuating(false);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setUploading(true);
    const fd = new FormData();
    Array.from(e.target.files).slice(0, 8).forEach((f) => fd.append('photos', f));
    try {
      const res = await fetch(`${API_URL}/api/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
      const data = await res.json();
      if (res.ok && data.urls) setForm((p) => ({ ...p, images: [...p.images, ...data.urls].slice(0, 8) }));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const autoTitle = form.title.trim() || `${form.year} ${form.brand} ${form.model} ${form.trim}`.trim();
      const res = await fetch(`${API_URL}/api/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, title: autoTitle })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Kaydedilemedi.');
        return;
      }
      onCreated();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const activeGroup = categoryTree.find((g) => g.id === form.mainCategory) || categoryTree[0];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14, zIndex: 65 }}>
      <form onSubmit={handleSubmit} style={{ background: '#fff', maxWidth: 820, width: '100%', borderRadius: 10, overflow: 'hidden', maxHeight: '93vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ background: '#0f172a', color: '#fff', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>Araç / Ürün Yükle & 48 Saatlik İhale Aç</strong>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#fff' }}><X size={20} /></button>
        </div>

        <div style={{ padding: 18, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 13 }}>
          {error && <div style={{ background: '#fef2f2', color: '#b91c1c', padding: 10, borderRadius: 6, fontSize: 12, fontWeight: 700 }}>{error}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700 }}>Satış Yöntemi</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })} style={{ width: '100%', padding: 9 }}>
                <option value="auction">Açık Artırma İhale (48 Saat)</option>
                <option value="standard">Sabit Fiyatlı İlan</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700 }}>Ana Kategori</label>
              <select value={form.mainCategory} onChange={(e) => setForm({ ...form, mainCategory: e.target.value, category: categoryTree.find((g) => g.id === e.target.value)?.items[0]?.name || 'Otomobil' })} style={{ width: '100%', padding: 9 }}>
                {categoryTree.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700 }}>Alt Kategori</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ width: '100%', padding: 9 }}>
                {activeGroup.items.map((i) => <option key={i.name} value={i.name}>{i.name}</option>)}
              </select>
            </div>
          </div>

          {form.mainCategory === 'Vasıta' && (
            <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <strong style={{ fontSize: 12.5 }}>Marka • Model • Paket Seçimi</strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <select value={form.brand} onChange={(e) => {
                  const b = e.target.value;
                  const firstModel = Object.keys(catalog[b] || {})[0] || '';
                  const firstTrim = catalog[b]?.[firstModel]?.trims?.[0] || '';
                  setForm({ ...form, brand: b, model: firstModel, trim: firstTrim, priceGbp: catalog[b]?.[firstModel]?.baseUsedGbp || form.priceGbp });
                }} style={{ padding: 9 }}>
                  {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <select value={form.model} onChange={(e) => {
                  const m = e.target.value;
                  const firstTrim = catalog[form.brand]?.[m]?.trims?.[0] || '';
                  setForm({ ...form, model: m, trim: firstTrim, priceGbp: catalog[form.brand]?.[m]?.baseUsedGbp || form.priceGbp });
                }} style={{ padding: 9 }}>
                  {models.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={form.trim} onChange={(e) => setForm({ ...form, trim: e.target.value })} style={{ padding: 9 }}>
                  {trims.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                <input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} placeholder="Yıl" style={{ padding: 8 }} />
                <input type="number" value={form.km} onChange={(e) => setForm({ ...form, km: Number(e.target.value) })} placeholder="KM" style={{ padding: 8 }} />
                <select value={form.steering} onChange={(e) => setForm({ ...form, steering: e.target.value })} style={{ padding: 8 }}><option>Sağ Direksiyon</option><option>Sol Direksiyon</option></select>
                <select value={form.customs} onChange={(e) => setForm({ ...form, customs: e.target.value })} style={{ padding: 8 }}><option>Gümrüklü</option><option>Gümrüksüz (Liman)</option></select>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10 }}>
            <input placeholder="İlan Başlığı (boş bırakılırsa otomatik oluşur)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ padding: 9 }} />
            <input type="number" min={10} value={form.priceGbp} onChange={(e) => setForm({ ...form, priceGbp: Number(e.target.value) })} style={{ padding: 9, fontWeight: 800 }} />
            <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} style={{ padding: 9 }}>
              {['Lefkoşa', 'Girne', 'Gazimağusa', 'İskele', 'Güzelyurt', 'Lefke'].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div style={{ background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: 8, padding: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 13, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: 6 }}><Bot size={18} /> AI İkinci El & Yeni Model Fiyat Araştırması</strong>
              <button type="button" disabled={valuating} onClick={handleRunAiValuation} style={{ background: '#1d4ed8', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
                {valuating ? 'Piyasa Taranıyor...' : 'İkinci El & Yeni Fiyatı Hesapla'}
              </button>
            </div>
            {aiValuation && (
              <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                <div style={{ background: '#fff', padding: 9, borderRadius: 6, border: '1px solid #bfdbfe' }}>
                  <div style={{ color: '#64748b', fontSize: 10.5 }}>2. EL PİYASA BANDI</div>
                  <strong>£{aiValuation.minGbp.toLocaleString()} – £{aiValuation.maxGbp.toLocaleString()}</strong>
                  <div style={{ color: '#1d4ed8', fontWeight: 800 }}>Tahmini: £{aiValuation.estimatedGbp.toLocaleString()}</div>
                </div>
                <div style={{ background: '#fff', padding: 9, borderRadius: 6, border: '1px solid #fde68a' }}>
                  <div style={{ color: '#92400e', fontSize: 10.5 }}>YENİ MODEL (0 KM) BANDI</div>
                  <strong>£{aiValuation.newMarketMinGbp.toLocaleString()} – £{aiValuation.newMarketMaxGbp.toLocaleString()}</strong>
                  <button type="button" onClick={() => setForm({ ...form, priceGbp: aiValuation.estimatedGbp })} style={{ marginTop: 4, background: '#dcfce7', color: '#15803d', border: '1px solid #86efac', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>2. El Tahminini Uygula</button>
                </div>
              </div>
            )}
          </div>

          {form.type === 'auction' && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: 12, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div><label style={{ fontSize: 11 }}><Calendar size={12} /> Canlı Tarih</label><input type="date" value={form.liveShowcase.date} onChange={(e) => setForm({ ...form, liveShowcase: { ...form.liveShowcase, date: e.target.value } })} style={{ width: '100%', padding: 8, background: '#fff' }} /></div>
              <div><label style={{ fontSize: 11 }}><Clock size={12} /> Başlangıç</label><input type="time" value={form.liveShowcase.startTime} onChange={(e) => setForm({ ...form, liveShowcase: { ...form.liveShowcase, startTime: e.target.value } })} style={{ width: '100%', padding: 8, background: '#fff' }} /></div>
              <div><label style={{ fontSize: 11 }}><Clock size={12} /> Bitiş</label><input type="time" value={form.liveShowcase.endTime} onChange={(e) => setForm({ ...form, liveShowcase: { ...form.liveShowcase, endTime: e.target.value } })} style={{ width: '100%', padding: 8, background: '#fff' }} /></div>
            </div>
          )}

          <label style={{ border: '1px dashed #64748b', padding: 11, textAlign: 'center', cursor: 'pointer', fontSize: 12, borderRadius: 8 }}>
            <Upload size={16} /> {uploading ? 'Yükleniyor...' : 'Fotoğraf Seç (Max 8)'}
            <input type="file" multiple accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
          </label>
          {form.images.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {form.images.map((u, i) => (
                <div key={i} style={{ position: 'relative' }}><img src={u} style={{ width: 70, height: 50, objectFit: 'cover', borderRadius: 4 }} /><button type="button" onClick={() => setForm({ ...form, images: form.images.filter((_, idx) => idx !== i) })} style={{ position: 'absolute', top: -5, right: -5, background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: 16, height: 16 }}><Trash2 size={9} /></button></div>
              ))}
            </div>
          )}

          <div style={{ fontSize: 11.5, color: '#92400e', background: '#fffbeb', padding: 8, borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={15} /> Cüzdan bakiyeniz: <strong>£{userBalance.toLocaleString()}</strong> • Kademeli blokaj/komisyon sunucuda otomatik uygulanır.
          </div>

          <button type="submit" disabled={uploading || submitting} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: 12, borderRadius: 6, fontWeight: 800 }}>
            <CheckCircle2 size={16} /> {form.type === 'auction' ? '48 Saatlik İhaleyi Başlat' : 'İlanı Yayına Al'}
          </button>
        </div>
      </form>
    </div>
  );
}