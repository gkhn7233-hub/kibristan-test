import TodaysAuctionView from './TodaysAuctionView';
import { useEffect, useState, type FormEvent } from 'react';
import { io } from 'socket.io-client';
import {
  Search, Gavel, Car, MapPin, ShieldCheck, PlusCircle, X, Clock, Phone,
  User, Wallet, LogOut, Lock, FileText, ShieldAlert,
  Trash2, Mail, Eye, Home, Wrench, ShoppingBag, Cog,
  Hammer, ChevronDown, ChevronUp, Leaf, Award, Bot, RefreshCw, CreditCard,
  BookOpen, CheckCircle2, TrendingUp, Scale, Store
} from 'lucide-react';
import { ReputationModal } from './ReputationModal';
import { DepositCenter } from './DepositCenter';
import { ListingCreateModal } from './ListingCreateModal';
import { VehicleValuationView } from './VehicleValuationView';
import { PlatformHero, PlatformBottomSections, LEGAL_DOCS } from './PlatformSections';

const API_URL = 'https://kibristan-test.onrender.com';
const socket = io(API_URL);

interface CategoryGroup {
  id: string;
  label: string;
  iconBg: string;
  iconType: 'car' | 'home' | 'wrench' | 'bag' | 'cog' | 'hammer';
  visibleCount: number;
  items: { name: string; eco?: boolean }[];
}

const CATEGORY_TREE: CategoryGroup[] = [
  {
    id: 'Vasıta', label: 'Vasıta', iconBg: '#dc2626', iconType: 'car', visibleCount: 9,
    items: [
      { name: 'Otomobil' }, { name: 'Arazi, SUV & Pickup' }, { name: 'Elektrikli Araçlar', eco: true },
      { name: 'Motosiklet' }, { name: 'Minivan & Panelvan' }, { name: 'Ticari Araçlar' },
      { name: 'Kiralık Araçlar' }, { name: 'Deniz Araçları' }, { name: 'Hasarlı Araçlar' },
      { name: 'Liman Teslim (Gümrüksüz)' }, { name: 'Klasik Araçlar' }
    ]
  },
  {
    id: 'Emlak', label: 'Emlak', iconBg: '#d97706', iconType: 'home', visibleCount: 7,
    items: [
      { name: 'Konut' }, { name: 'İş Yeri' }, { name: 'Arsa' }, { name: 'Konut Projeleri' },
      { name: 'Bina' }, { name: 'Devre Mülk' }, { name: 'Turistik Tesis' }
    ]
  },
  {
    id: 'Yedek Parça, Aksesuar, Donanım & Tuning', label: 'Yedek Parça & Tuning',
    iconBg: '#0d9488', iconType: 'wrench', visibleCount: 3,
    items: [{ name: 'Otomotiv Ekipmanları' }, { name: 'Motosiklet Ekipmanları' }, { name: 'Deniz Aracı Ekipmanları' }]
  },
  {
    id: 'İkinci El ve Sıfır Alışveriş', label: 'İkinci El & Alışveriş',
    iconBg: '#4f46e5', iconType: 'bag', visibleCount: 8,
    items: [
      { name: 'Bilgisayar' }, { name: 'Cep Telefonu & Aksesuar' }, { name: 'Fotoğraf & Kamera' },
      { name: 'Ev Dekorasyon' }, { name: 'Ev Elektroniği' }, { name: 'Elektrikli Ev Aletleri' },
      { name: 'Giyim & Aksesuar' }, { name: 'Saat' }, { name: 'Anne & Bebek' },
      { name: 'Bahçe & Yapı Market' }, { name: 'Teknik Elektronik' }, { name: 'Diğer Her Şey' }
    ]
  },
  {
    id: 'İş Makineleri & Sanayi', label: 'İş Makineleri & Sanayi', iconBg: '#7c3aed', iconType: 'cog', visibleCount: 4,
    items: [{ name: 'İş Makineleri' }, { name: 'Tarım Makineleri' }, { name: 'Sanayi' }, { name: 'Elektrik & Enerji' }]
  },
  {
    id: 'Ustalar ve Hizmetler', label: 'Ustalar ve Hizmetler', iconBg: '#0284c7', iconType: 'hammer', visibleCount: 3,
    items: [
      { name: 'Ev Tadilat & Dekorasyon' }, { name: 'Nakliye' }, { name: 'Araç Servis & Bakım' },
      { name: 'Oto Ekspertiz' }, { name: 'Gümrük & Kayıt Takip' }
    ]
  }
];

function resolveMainCategory(mainCategory: string | undefined, category: string): string {
  if (mainCategory) return mainCategory;
  const found = CATEGORY_TREE.find((g) => g.items.some((sub) => sub.name === category));
  return found ? found.id : 'Vasıta';
}

const SYMBOLS = { GBP: '£', TRY: '₺', EUR: '€', USD: '$' };

export default function App() {
  const [listings, setListings] = useState<any[]>([]);
  const [currency, setCurrency] = useState<'GBP' | 'TRY' | 'EUR' | 'USD'>('GBP');
  const [fxRates, setFxRates] = useState<{ GBP: number; TRY: number; EUR: number; USD: number }>({
    GBP: 1, TRY: 57.5, EUR: 1.18, USD: 1.27
  });
  const [fxMeta, setFxMeta] = useState<{ updatedAt?: string; source?: string }>({});
  const [search, setSearch] = useState('');
  const [selectedMainCat, setSelectedMainCat] = useState('Tümü');
  const [selectedSubCat, setSelectedSubCat] = useState('Tümü');
  const [onlyAuctions, setOnlyAuctions] = useState(false);
  const [showAuctionGuide, setShowAuctionGuide] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [selectedDistrict, setSelectedDistrict] = useState('Tümü');
  const [activeItem, setActiveItem] = useState<any | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [depositTargetListing, setDepositTargetListing] = useState<any | null>(null);
  const [now, setNow] = useState(Date.now());

  const [token, setToken] = useState<string | null>(localStorage.getItem('kibristan_token'));
  const [user, setUser] = useState<any | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [devOtpHint, setDevOtpHint] = useState<string | undefined>(undefined);
  const [viewMode, setViewMode] = useState<'market' | 'dashboard' | 'admin' | 'valuation'>('market');
  const [dashTab, setDashTab] = useState<'kyc' | 'finance' | 'logs'>('kyc');
  const [adminData, setAdminData] = useState<any | null>(null);
  const [adminTab, setAdminTab] = useState<'users' | 'finance' | 'auctions' | 'logs'>('users');
  const [kycInspectUser, setKycInspectUser] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [repModalTarget, setRepModalTarget] = useState<{ userId: string; listingId?: string } | null>(null);

  const [showAuthModal, setShowAuthModal] = useState<'login' | 'register' | null>(null);
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpMsg, setOtpMsg] = useState('');
  const [bidNotice, setBidNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [kvkkPreviewOpen, setKvkkPreviewOpen] = useState(false);

  const [authForm, setAuthForm] = useState({
    accountType: 'individual' as 'individual' | 'corporate_seller',
    fullName: '', email: '', password: '', phone: '', idNumber: '',
    companyName: '', sellerCategories: '', sellerNote: '', acceptedKvkk: false
  });
  const [idDocFile, setIdDocFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [idPreview, setIdPreview] = useState<string | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);

  const openRegisterModal = (accountType: 'individual' | 'corporate_seller' = 'individual') => {
    setAuthError('');
    setRegisterStep(1);
    setAuthForm((prev) => ({ ...prev, accountType }));
    setShowAuthModal('register');
  };

  const fetchRates = async (forceRefresh = false) => {
    try {
      const res = await fetch(`${API_URL}${forceRefresh ? '/api/rates/refresh' : '/api/rates'}`, {
        method: forceRefresh ? 'POST' : 'GET'
      });
      if (res.ok) {
        const data = await res.json();
        if (data.rates) setFxRates(data.rates);
        setFxMeta({ updatedAt: data.updatedAt, source: data.source });
      }
    } catch {}
  };

  const fetchListings = async () => {
    const res = await fetch(`${API_URL}/api/listings`);
    if (res.ok) setListings(await res.json());
  };

  const fetchUserData = async (currentToken: string) => {
    try {
      const res = await fetch(`${API_URL}/api/user/me`, { headers: { Authorization: `Bearer ${currentToken}` } });
      if (!res.ok) { handleLogout(); return; }
      const data = await res.json();
      setUser(data.user);
      setLogs(data.logs || []);
      setTransactions(data.transactions || []);
      if (data.devOtpHint) setDevOtpHint(data.devOtpHint);
    } catch {}
  };

  const fetchAdminOverview = async (currentToken: string) => {
    const res = await fetch(`${API_URL}/api/admin/overview`, { headers: { Authorization: `Bearer ${currentToken}` } });
    if (res.ok) {
      const overview = await res.json();
      setAdminData(overview);
      setKycInspectUser((prev: any) => (prev ? overview.users.find((u: any) => u.id === prev.id) || prev : null));
    }
  };

  useEffect(() => {
    fetchRates();
    fetchListings();
    if (token) fetchUserData(token);
    socket.on('listings_updated', (updated: any[]) => {
      setListings(updated);
      setActiveItem((prev: any) => (prev ? updated.find((u) => u.id === prev.id) || prev : null));
      const t = localStorage.getItem('kibristan_token');
      if (t) { fetchUserData(t); fetchAdminOverview(t); }
    });
    socket.on('bid_error', (msg: string) => setBidNotice({ type: 'error', text: msg }));
    socket.on('bid_success', (data: { message: string }) => {
      setBidNotice({ type: 'success', text: data.message });
      const t = localStorage.getItem('kibristan_token');
      if (t) fetchUserData(t);
    });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const fxTimer = setInterval(() => fetchRates(), 5 * 60 * 1000);
    return (
    <>
      <TodaysAuctionView listings={listings} formatPrice={formatPrice} />) => {
      socket.off('listings_updated'); socket.off('bid_error'); socket.off('bid_success');
      clearInterval(timer); clearInterval(fxTimer);
    };
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('kibristan_token');
    setToken(null); setUser(null); setLogs([]); setTransactions([]); setAdminData(null); setDevOtpHint(undefined); setViewMode('market');
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (showAuthModal === 'register') {
      if (registerStep === 1) {
        if (!authForm.acceptedKvkk) { setAuthError('KVKK ve Gizlilik Politikası şartlarını onaylamalısınız.'); return; }
        if (authForm.accountType === 'corporate_seller' && (!authForm.companyName.trim() || !authForm.sellerCategories.trim())) {
          setAuthError('Satıcı / Galeri üyeliği için şirket/galeri adı ve ürün kategorilerini girin.'); return;
        }
        setRegisterStep(2); return;
      }
      if (!idDocFile || !selfieFile) { setAuthError('Hem Kimlik Ön Yüzü hem de Selfie seçmelisiniz.'); return; }
      setSubmitting(true);
      try {
        const fd = new FormData();
        Object.entries(authForm).forEach(([k, v]) => fd.append(k, String(v)));
        fd.append('idDocument', idDocFile); fd.append('selfie', selfieFile);
        const res = await fetch(`${API_URL}/api/auth/register`, { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) { setAuthError(data.error || 'Başvuru kaydedilemedi.'); return; }
        localStorage.setItem('kibristan_token', data.token);
        setToken(data.token); setUser(data.user);
        if (data.devOtpHint) setDevOtpHint(data.devOtpHint);
        setShowAuthModal(null); setRegisterStep(1);
        setIdDocFile(null); setSelfieFile(null); setIdPreview(null); setSelfiePreview(null);
        setDashTab('kyc'); setViewMode('dashboard');
      } catch { setAuthError('Sunucuya bağlanılamadı.'); } finally { setSubmitting(false); }
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authForm.email, password: authForm.password })
      });
      const data = await res.json();
      if (!res.ok) { setAuthError(data.error || 'Giriş başarısız.'); return; }
      localStorage.setItem('kibristan_token', data.token);
      setToken(data.token); setUser(data.user); setShowAuthModal(null);
      if (!data.user.isVerified) { setDashTab('kyc'); setViewMode('dashboard'); }
    } finally { setSubmitting(false); }
  };

  const handleVerifyEmailOtp = async (e: FormEvent) => {
    e.preventDefault(); if (!token) return; setOtpMsg('');
    const res = await fetch(`${API_URL}/api/auth/verify-email`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code: otpInput })
    });
    const data = await res.json();
    if (!res.ok) { setOtpMsg(data.error || 'Kod hatalı.'); return; }
    setUser(data.user); setDevOtpHint(undefined); setOtpInput(''); fetchUserData(token);
  };

  const handleResendOtp = async () => {
    if (!token) return;
    const res = await fetch(`${API_URL}/api/auth/resend-otp`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (data.devOtpHint) setDevOtpHint(data.devOtpHint);
    setOtpMsg(data.message || 'Kod gönderildi.');
  };

  const handleResubmitKyc = async (e: FormEvent) => {
    e.preventDefault(); if (!token || !idDocFile || !selfieFile) return;
    setSubmitting(true);
    try {
      const fd = new FormData(); fd.append('idDocument', idDocFile); fd.append('selfie', selfieFile);
      const res = await fetch(`${API_URL}/api/user/kyc-resubmit`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
      if (res.ok) { setIdDocFile(null); setSelfieFile(null); setIdPreview(null); setSelfiePreview(null); fetchUserData(token); }
    } finally { setSubmitting(false); }
  };

  const handlePlaceBid = (item: any, increment: number) => {
    setBidNotice(null);
    if (!token) { setShowAuthModal('login'); return; }
    socket.emit('place_bid', { id: item.id, amount: item.priceGbp + increment, token });
  };

  const handleFinalizeAuction = async (id: string) => {
    if (!token) return;
    await fetch(`${API_URL}/api/auctions/${id}/finalize`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    fetchUserData(token); if (user?.role === 'admin') fetchAdminOverview(token);
  };

  const handleAdminKycDecision = async (targetUserId: string, decision: 'approved' | 'rejected') => {
    if (!token) return;
    await fetch(`${API_URL}/api/admin/users/${targetUserId}/kyc`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ decision, reason: rejectReason })
    });
    setKycInspectUser(null); setRejectReason(''); fetchAdminOverview(token);
  };

  const handleAdminReputation = async (targetUserId: string, delta: number) => {
    if (!token) return;
    const res = await fetch(`${API_URL}/api/admin/users/${targetUserId}/reputation`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ delta })
    });
    const data = await res.json();
    if (!res.ok) { alert(data.error); return; }
    fetchAdminOverview(token); fetchUserData(token);
  };

  const handleAdminTxDecision = async (txId: string, decision: 'approved' | 'rejected') => {
    if (!token) return;
    await fetch(`${API_URL}/api/admin/transactions/${txId}/decision`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ decision })
    });
    fetchAdminOverview(token); fetchUserData(token);
  };

  const handleAdminDeleteListing = async (listingId: string) => {
    if (!token) return;
    await fetch(`${API_URL}/api/admin/listings/${listingId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchAdminOverview(token);
  };

  const formatPrice = (gbp: number) => `${SYMBOLS[currency]}${Math.round(gbp * (fxRates[currency] || 1)).toLocaleString('tr-TR')}`;
  const formatRemaining = (endTime?: number) => {
    if (!endTime) return '';
    const diff = Math.max(0, Math.floor((endTime - now) / 1000));
    const h = Math.floor(diff / 3600);
    const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const s = String(diff % 60).padStart(2, '0');
    return `${h}s ${m}d ${s}sn`;
  };

  const isFullyApproved = Boolean(user && user.emailVerified && user.kycStatus === 'approved');
  const renderCategoryIcon = (type: CategoryGroup['iconType']) => {
    const p = { size: 14, color: '#fff' };
    if (type === 'car') return <Car {...p} />;
    if (type === 'home') return <Home {...p} />;
    if (type === 'wrench') return <Wrench {...p} />;
    if (type === 'bag') return <ShoppingBag {...p} />;
    if (type === 'cog') return <Cog {...p} />;
    return <Hammer {...p} />;
  };

  const filtered = listings.filter((item) => {
    const itemMain = resolveMainCategory(item.mainCategory, item.category);
    const matchSearch = item.title.toLowerCase().includes(search.toLowerCase()) || item.id.toLowerCase().includes(search.toLowerCase()) || item.district.toLowerCase().includes(search.toLowerCase());
    const matchAuction = !onlyAuctions || item.type === 'auction';
    const matchMain = selectedMainCat === 'Tümü' || itemMain === selectedMainCat;
    const matchSub = selectedSubCat === 'Tümü' || item.category === selectedSubCat;
    const matchDist = selectedDistrict === 'Tümü' || item.district === selectedDistrict;
    return matchSearch && matchAuction && matchMain && matchSub && matchDist;
  });

  const auctions = filtered.filter((i) => i.type === 'auction');
  const standards = filtered.filter((i) => i.type === 'standard');

  const scrollToMarket = () => {
    setViewMode('market'); setOnlyAuctions(false);
    setTimeout(() => document.getElementById('vitrin-alani')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: '#0f172a', color: '#94a3b8', fontSize: 11, padding: '5px 16px', borderBottom: '1px solid #1e293b' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span>{fxMeta.source || 'Canlı Kur'}:</span>
            <strong style={{ color: '#e2e8f0' }}>£1 = ₺{fxRates.TRY.toFixed(2)}</strong> |
            <strong style={{ color: '#e2e8f0' }}>£1 = €{fxRates.EUR.toFixed(2)}</strong> |
            <strong style={{ color: '#e2e8f0' }}>£1 = ${fxRates.USD.toFixed(2)}</strong>
            <button onClick={() => fetchRates(true)} style={{ background: '#1e293b', color: '#facc15', border: '1px solid #334155', borderRadius: 4, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>↻ Kuru Güncelle</button>
          </span>
          <span>AI KKTC Değerleme • 48 Saatlik Süreli Açık Artırma İhale • Güvenli Emanet Teminat Sistemi</span>
        </div>
      </div>

      <header style={{ background: '#1e293b', color: '#fff', padding: '12px 0', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div onClick={() => { setViewMode('market'); setSelectedMainCat('Tümü'); setSelectedSubCat('Tümü'); setOnlyAuctions(false); setSelectedDistrict('Tümü'); setSearch(''); }} style={{ background: '#facc15', color: '#0f172a', fontWeight: 900, fontSize: 20, padding: '6px 14px', borderRadius: 6, cursor: 'pointer' }}>
            kıbrıstan.com
          </div>

          <div style={{ flex: 1, minWidth: 210, display: 'flex', background: '#0f172a', borderRadius: 6, border: '1px solid #334155', overflow: 'hidden' }}>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Marka, model, ilçe veya ihale/ilan no ile ara..." style={{ flex: 1, background: 'transparent', border: 'none', color: '#fff', padding: '9px 12px', fontSize: 13 }} />
            <button style={{ background: 'transparent', border: 'none', color: '#94a3b8', padding: '0 12px' }}><Search size={16} /></button>
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            {(['GBP', 'TRY', 'EUR', 'USD'] as const).map((c) => (
              <button key={c} onClick={() => setCurrency(c)} style={{ background: currency === c ? '#facc15' : '#0f172a', color: currency === c ? '#0f172a' : '#cbd5e1', border: '1px solid #334155', padding: '6px 9px', borderRadius: 5, fontSize: 12, fontWeight: 700 }}>{SYMBOLS[c]}</button>
            ))}
          </div>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              {user.role === 'admin' && (
                <button onClick={() => { setViewMode(viewMode === 'admin' ? 'market' : 'admin'); if (token) fetchAdminOverview(token); }} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 6, fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <ShieldAlert size={14} /> Admin Paneli
                </button>
              )}
              <button onClick={() => { setDepositTargetListing(null); setDashTab('finance'); setViewMode('dashboard'); }} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <CreditCard size={14} /> Depozito Yatır
              </button>
              <button onClick={() => { setDashTab('kyc'); setViewMode(viewMode === 'dashboard' ? 'market' : 'dashboard'); }} style={{ background: '#0f172a', color: '#facc15', border: '1px solid #334155', padding: '8px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Wallet size={14} /> {user.fullName.split(' ')[0]} • {typeof user.trustScore === 'number' ? `${user.trustScore} Puan` : 'Puansız'} • £{user.walletBalance.toLocaleString()}
              </button>
              <button onClick={handleLogout} style={{ background: '#334155', color: '#fff', border: 'none', padding: '8px 10px', borderRadius: 6 }}><LogOut size={14} /></button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => { setAuthError(''); setShowAuthModal('login'); }} style={{ background: 'transparent', color: '#fff', border: '1px solid #475569', padding: '8px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>Giriş Yap</button>
              <button onClick={() => openRegisterModal('individual')} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '8px 13px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>Doğrulanmış Üyelik Aç</button>
            </div>
          )}

          <button onClick={() => { if (!user) return setShowAuthModal('login'); if (!isFullyApproved) { setDashTab('kyc'); return setViewMode('dashboard'); } setShowAddModal(true); }} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: 6, fontWeight: 700, fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
            <PlusCircle size={14} /> İlan / İhale Aç
          </button>

          <button onClick={() => setViewMode(viewMode === 'valuation' ? 'market' : 'valuation')} style={{ background: '#facc15', color: '#0f172a', border: 'none', padding: '8px 13px', borderRadius: 6, fontWeight: 800, fontSize: 12 }}>
            Araç Değerleme
          </button>
        </div>
      </header>

      {viewMode === 'valuation' ? (
        <VehicleValuationView formatPrice={formatPrice} onBack={() => setViewMode('market')} />
      ) : viewMode === 'admin' && user?.role === 'admin' && adminData ? (
        <main style={{ maxWidth: 1240, width: '100%', margin: '20px auto', padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1 style={{ fontSize: 20, fontWeight: 900, color: '#991b1b' }}>Yönetici Kontrol Merkezi</h1>
            <button onClick={() => setViewMode('market')} style={{ background: '#1e293b', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: 6, fontSize: 12 }}>← Vitrine Dön</button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['users', 'finance', 'auctions', 'logs'].map((t) => (
              <button key={t} onClick={() => setAdminTab(t as any)} style={{ background: adminTab === t ? '#1e293b' : '#fff', color: adminTab === t ? '#facc15' : '#334155', border: '1px solid #cbd5e1', padding: '8px 14px', borderRadius: 6, fontWeight: 700, fontSize: 13 }}>{t.toUpperCase()}</button>
            ))}
          </div>
          {adminTab === 'users' && (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <tbody>
                  {adminData.users.map((u: any) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: 10 }}><strong>{u.fullName}</strong> ({u.email})</td>
                      <td style={{ padding: 10 }}>{u.kycStatus} • {typeof u.trustScore === 'number' ? `${u.trustScore} Puan` : 'Puansız'}</td>
                      <td style={{ padding: 10, display: 'flex', gap: 6 }}>
                        {u.idDocFile && u.selfieFile && <button onClick={() => setKycInspectUser(u)} style={{ background: '#1e293b', color: '#facc15', border: 'none', padding: '4px 8px', borderRadius: 4 }}><Eye size={12} /> KYC</button>}
                        <button onClick={() => handleAdminReputation(u.id, 10)} style={{ background: '#dcfce7', border: '1px solid #86efac', padding: '4px 8px', borderRadius: 4 }}>+10</button>
                        <button onClick={() => handleAdminReputation(u.id, -25)} style={{ background: '#fee2e2', border: '1px solid #fca5a5', padding: '4px 8px', borderRadius: 4 }}>-25</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {adminTab === 'finance' && (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
              {(adminData.transactions || []).map((tx: any) => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 }}>
                  <span>{tx.id} • {tx.userName} • {tx.paidSymbol}{tx.paidAmount} → £{tx.amountGbp}</span>
                  {tx.status === 'pending' ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => handleAdminTxDecision(tx.id, 'approved')} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: 4 }}>Onayla</button>
                      <button onClick={() => handleAdminTxDecision(tx.id, 'rejected')} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: 4 }}>Reddet</button>
                    </div>
                  ) : <strong>{tx.status}</strong>}
                </div>
              ))}
            </div>
          )}
          {adminTab === 'auctions' && (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
              {adminData.listings.map((l: any) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 }}>
                  <span><strong>{l.id}</strong> {l.title} (£{l.priceGbp})</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {l.type === 'auction' && l.status === 'active' && <button onClick={() => handleFinalizeAuction(l.id)} style={{ background: '#1e293b', color: '#facc15', border: 'none', padding: '4px 8px', borderRadius: 4 }}>Sonlandır</button>}
                    <button onClick={() => handleAdminDeleteListing(l.id)} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: 4 }}><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {adminTab === 'logs' && (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14, fontSize: 12 }}>
              {adminData.auditLogs.map((log: any) => <div key={log.id} style={{ padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>{log.action}: {log.details}</div>)}
            </div>
          )}
        </main>
      ) : viewMode === 'dashboard' && user && token ? (
        <main style={{ maxWidth: 1240, width: '100%', margin: '20px auto', padding: '0 16px', display: 'grid', gridTemplateColumns: '250px 1fr', gap: 20 }}>
          <aside style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800 }}>{user.companyName || user.fullName}</div>
            <button onClick={() => setDashTab('kyc')} style={{ padding: 10, borderRadius: 6, border: 'none', textAlign: 'left', background: dashTab === 'kyc' ? '#eff6ff' : 'transparent' }}><ShieldCheck size={15} /> Doğrulama</button>
            <button onClick={() => setDashTab('finance')} style={{ padding: 10, borderRadius: 6, border: 'none', textAlign: 'left', background: dashTab === 'finance' ? '#eff6ff' : 'transparent' }}><CreditCard size={15} /> Depozito</button>
            <button onClick={() => setDashTab('logs')} style={{ padding: 10, borderRadius: 6, border: 'none', textAlign: 'left', background: dashTab === 'logs' ? '#eff6ff' : 'transparent' }}><FileText size={15} /> Kayıtlar</button>
            <button onClick={() => setViewMode('market')} style={{ padding: 9, borderRadius: 6, border: '1px solid #cbd5e1', marginTop: 8 }}>← Vitrine Dön</button>
          </aside>
          <div>
            {dashTab === 'finance' ? (
              <DepositCenter user={user} token={token} isFullyApproved={isFullyApproved} transactions={transactions} listings={listings} initialListing={depositTargetListing} onRefresh={() => fetchUserData(token)} />
            ) : dashTab === 'kyc' ? (
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div><Mail size={16} /> E-posta: {user.emailVerified ? 'Onaylı ✓' : 'Bekliyor'} {devOtpHint && <strong>(Kod: {devOtpHint})</strong>}</div>
                {!user.emailVerified && (
                  <form onSubmit={handleVerifyEmailOtp} style={{ display: 'flex', gap: 8 }}>
                    <input value={otpInput} onChange={(e) => setOtpInput(e.target.value)} placeholder="6 haneli kod" style={{ padding: 9 }} />
                    <button type="submit" style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '9px 14px', borderRadius: 6 }}>Onayla</button>
                    <button type="button" onClick={handleResendOtp} style={{ padding: '9px 12px' }}>Tekrar</button>
                  </form>
                )}
                {otpMsg && <div style={{ color: '#b91c1c', fontSize: 12 }}>{otpMsg}</div>}
                <div><Bot size={16} /> KYC Durumu: <strong>{user.kycStatus}</strong> • {typeof user.trustScore === 'number' ? `${user.trustScore}/100 Puan` : 'Puansız'}</div>
                {user.kycStatus === 'rejected' && (
                  <form onSubmit={handleResubmitKyc} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <input type="file" onChange={(e) => setIdDocFile(e.target.files?.[0] || null)} required />
                    <input type="file" onChange={(e) => setSelfieFile(e.target.files?.[0] || null)} required />
                    <button type="submit" disabled={submitting} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: 9, borderRadius: 6 }}>Yeniden Yükle</button>
                  </form>
                )}
              </div>
            ) : (
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 18, fontSize: 12 }}>
                <Award size={16} /> {logs.map((l: any) => <div key={l.id} style={{ padding: '6px 0', borderBottom: '1px solid #f1f5f9' }}>{l.details}</div>)}
              </div>
            )}
          </div>
        </main>
      ) : (
        <>
          <PlatformHero
            user={user} auctions={listings.filter((l) => l.type === 'auction')} formatPrice={formatPrice} formatRemaining={formatRemaining}
            onOpenRegister={() => openRegisterModal('individual')} onOpenLogin={() => { setAuthError(''); setShowAuthModal('login'); }}
            onSelectAuctions={() => { setOnlyAuctions(true); setShowAuctionGuide(true); document.getElementById('vitrin-alani')?.scrollIntoView({ behavior: 'smooth' }); }}
            onOpenItem={(item) => { setBidNotice(null); setActivePhotoIdx(0); setActiveItem(item); }} onScrollToMarket={scrollToMarket}
          />
          <main id="vitrin-alani" style={{ maxWidth: 1240, width: '100%', margin: '22px auto 0', padding: '0 16px', display: 'grid', gridTemplateColumns: '255px 1fr', gap: 18, alignItems: 'start' }}>
            <aside style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14, fontSize: 13 }}>
              <div onClick={() => { setOnlyAuctions(true); setSelectedMainCat('Tümü'); setSelectedSubCat('Tümü'); }} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 800, color: '#b91c1c', marginBottom: 10 }}>
                <Gavel size={15} /> Açık Artırma ({listings.filter((l) => l.type === 'auction').length})
              </div>
              {CATEGORY_TREE.map((g) => {
                const exp = Boolean(expandedGroups[g.id]);
                const items = exp ? g.items : g.items.slice(0, g.visibleCount);
                return (
                  <div key={g.id} style={{ borderTop: '1px solid #f1f5f9', paddingTop: 9, marginTop: 9 }}>
                    <div onClick={() => { setOnlyAuctions(false); setSelectedMainCat(g.id); setSelectedSubCat('Tümü'); }} style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', fontWeight: 700, color: '#1e3a8a', marginBottom: 5 }}>
                      <span style={{ width: 22, height: 22, borderRadius: '50%', background: g.iconBg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{renderCategoryIcon(g.iconType)}</span>
                      <span>{g.label}</span>
                    </div>
                    <div style={{ paddingLeft: 29, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {items.map((sub) => (
                        <div key={sub.name} onClick={() => { setOnlyAuctions(false); setSelectedMainCat(g.id); setSelectedSubCat(sub.name); }} style={{ cursor: 'pointer', color: '#2563eb', fontSize: 12 }}>
                          {sub.name} {sub.eco && <Leaf size={11} color="#16a34a" />}
                        </div>
                      ))}
                      {g.items.length > g.visibleCount && (
                        <div onClick={() => setExpandedGroups((p) => ({ ...p, [g.id]: !exp }))} style={{ cursor: 'pointer', fontSize: 11.5, color: '#64748b' }}>
                          {exp ? 'Daralt' : 'Tümü'} {exp ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 9, marginTop: 9 }}>
                <div style={{ fontWeight: 800, marginBottom: 4 }}><MapPin size={14} /> İlçeler</div>
                {['Tümü', 'Lefkoşa', 'Girne', 'Gazimağusa', 'İskele', 'Güzelyurt', 'Lefke'].map((d) => (
                  <div key={d} onClick={() => setSelectedDistrict(d)} style={{ padding: '3px 6px', cursor: 'pointer', color: selectedDistrict === d ? '#1d4ed8' : '#475569', fontWeight: selectedDistrict === d ? 700 : 400 }}>{d}</div>
                ))}
              </div>
            </aside>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {onlyAuctions && showAuctionGuide && (
                <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, padding: 16, fontSize: 12.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginBottom: 6 }}>
                    <span><Scale size={15} /> 48 Saatlik İhale Kuralları</span>
                    <button onClick={() => setShowAuctionGuide(false)} style={{ border: 'none', background: 'transparent' }}><BookOpen size={14} /></button>
                  </div>
                  Kimlik onaylı üyeler günde 2 ihaleye katılır; son 5 dakikada teklif gelirse süre +5 dk uzar.
                </div>
              )}

              {auctions.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16 }}>
                  <h2 style={{ fontSize: 15, fontWeight: 800, color: '#b91c1c', marginBottom: 12 }}>Açık Artırma İhaleleri</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 14 }}>
                    {auctions.map((item) => (
                      <div key={item.id} onClick={() => { setBidNotice(null); setActivePhotoIdx(0); setActiveItem(item); }} style={{ border: '1px solid #fecaca', borderRadius: 8, overflow: 'hidden', cursor: 'pointer' }}>
                        <img src={item.image} alt={item.title} style={{ width: '100%', height: 145, objectFit: 'cover' }} />
                        <div style={{ padding: 12 }}>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{item.title}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{item.district} • <Clock size={11} /> {formatRemaining(item.endTime)}</div>
                          {item.aiValuation && <div style={{ fontSize: 11, color: '#1d4ed8', marginTop: 4 }}>2. El AI: {formatPrice(item.aiValuation.minGbp)} – {formatPrice(item.aiValuation.maxGbp)}</div>}
                          <strong style={{ display: 'block', marginTop: 6, color: '#b91c1c', fontSize: 16 }}>{formatPrice(item.priceGbp)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!onlyAuctions && standards.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16 }}>
                  <h2 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>İlan Vitrini</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 14 }}>
                    {standards.map((item) => (
                      <div key={item.id} onClick={() => { setActivePhotoIdx(0); setActiveItem(item); }} style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', cursor: 'pointer' }}>
                        <img src={item.image} alt={item.title} style={{ width: '100%', height: 130, objectFit: 'cover' }} />
                        <div style={{ padding: 10 }}>
                          <div style={{ fontWeight: 700, fontSize: 12.5 }}>{item.title}</div>
                          <strong style={{ fontSize: 15 }}>{formatPrice(item.priceGbp)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </main>
          <PlatformBottomSections onSelectAuctions={() => setOnlyAuctions(true)} onScrollToMarket={scrollToMarket} onOpenFinance={() => { if (!user) return setShowAuthModal('login'); setDashTab('finance'); setViewMode('dashboard'); }} onOpenSellerRegister={() => openRegisterModal('corporate_seller')} />
        </>
      )}

      {repModalTarget && <ReputationModal targetUserId={repModalTarget.userId} listingId={repModalTarget.listingId} token={token} currentUserId={user?.id} onClose={() => setRepModalTarget(null)} onReviewSubmitted={fetchListings} />}

      {kycInspectUser && token && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 70 }}>
          <div style={{ background: '#fff', maxWidth: 780, width: '100%', borderRadius: 8, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>KYC İnceleme — {kycInspectUser.fullName}</strong><button onClick={() => setKycInspectUser(null)}><X size={18} /></button></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <img src={`${API_URL}/api/admin/kyc-file/${kycInspectUser.idDocFile}?token=${token}`} style={{ width: '100%', height: 220, objectFit: 'contain', background: '#0f172a' }} />
              <img src={`${API_URL}/api/admin/kyc-file/${kycInspectUser.selfieFile}?token=${token}`} style={{ width: '100%', height: 220, objectFit: 'contain', background: '#0f172a' }} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => handleAdminKycDecision(kycInspectUser.id, 'approved')} style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '9px 14px', borderRadius: 6 }}>Onayla</button>
              <input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Red sebebi" style={{ flex: 1, padding: 8 }} />
              <button onClick={() => handleAdminKycDecision(kycInspectUser.id, 'rejected')} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '9px 14px', borderRadius: 6 }}>Reddet</button>
            </div>
          </div>
        </div>
      )}

      {activeItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14, zIndex: 55 }}>
          <div style={{ background: '#fff', maxWidth: 860, width: '100%', borderRadius: 10, overflow: 'hidden', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ background: '#0f172a', color: '#fff', padding: '12px 18px', display: 'flex', justifyContent: 'space-between' }}><strong>{activeItem.title}</strong><button onClick={() => setActiveItem(null)} style={{ background: 'transparent', border: 'none', color: '#fff' }}><X size={20} /></button></div>
            <div style={{ padding: 18, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              <div>
                <img src={(activeItem.images?.[activePhotoIdx]) || activeItem.image} style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 8 }} />
                {activeItem.aiValuation && (
                  <div style={{ background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: 8, padding: 10, marginTop: 10, fontSize: 12 }}>
                    <div><TrendingUp size={14} /> 2. El AI: <strong>{formatPrice(activeItem.aiValuation.minGbp)} – {formatPrice(activeItem.aiValuation.maxGbp)}</strong></div>
                    <div>Yeni Model: <strong>{formatPrice(activeItem.aiValuation.newMarketMinGbp)} – {formatPrice(activeItem.aiValuation.newMarketMaxGbp)}</strong></div>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 26, fontWeight: 900 }}>{formatPrice(activeItem.priceGbp)}</div>
                {activeItem.type === 'auction' && activeItem.status === 'active' ? (
                  <>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {[100, 250, 500].map((inc) => <button key={inc} onClick={() => handlePlaceBid(activeItem, inc)} style={{ flex: 1, background: '#16a34a', color: '#fff', border: 'none', padding: 10, borderRadius: 6, fontWeight: 700 }}>+£{inc}</button>)}
                    </div>
                    {bidNotice && (
                      <div style={{ fontSize: 12, color: bidNotice.type === 'error' ? '#b91c1c' : '#15803d' }}>
                        {bidNotice.text}
                        {bidNotice.type === 'error' && user && <button onClick={() => { setDepositTargetListing(activeItem); setActiveItem(null); setDashTab('finance'); setViewMode('dashboard'); }} style={{ display: 'block', marginTop: 6 }}>Depozito Yatır →</button>}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: '#64748b' }}><Lock size={12} /> Doğrulanmış hesap + 45 puan + teminat gerekir.</div>
                    {user?.role === 'admin' && <button onClick={() => handleFinalizeAuction(activeItem.id)} style={{ background: '#1e293b', color: '#facc15', border: 'none', padding: 7, borderRadius: 5 }}><RefreshCw size={12} /> İhaleyi Sonlandır</button>}
                  </>
                ) : (
                  <button style={{ background: '#16a34a', color: '#fff', border: 'none', padding: 11, borderRadius: 6, fontWeight: 700 }}><Phone size={15} /> WhatsApp ile İletişime Geç</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showAuthModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14, zIndex: 60 }}>
          <form onSubmit={handleAuthSubmit} style={{ background: '#fff', maxWidth: 520, width: '100%', borderRadius: 10, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong><User size={16} /> {showAuthModal === 'register' ? `Kayıt (${registerStep}/2)` : 'Giriş'}</strong><button type="button" onClick={() => setShowAuthModal(null)} style={{ background: 'transparent', border: 'none' }}><X size={18} /></button></div>
            {authError && <div style={{ color: '#b91c1c', fontSize: 12, fontWeight: 700 }}>{authError}</div>}
            {showAuthModal === 'register' ? (
              registerStep === 1 ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button type="button" onClick={() => setAuthForm({ ...authForm, accountType: 'individual' })} style={{ padding: 8, fontWeight: 700, background: authForm.accountType === 'individual' ? '#e2e8f0' : '#f8fafc' }}>Bireysel</button>
                    <button type="button" onClick={() => setAuthForm({ ...authForm, accountType: 'corporate_seller' })} style={{ padding: 8, fontWeight: 700, background: authForm.accountType === 'corporate_seller' ? '#facc15' : '#f8fafc' }}><Store size={13} /> Satıcı / Galeri</button>
                  </div>
                  <input required placeholder="Ad Soyad" value={authForm.fullName} onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })} style={{ padding: 9 }} />
                  <input required placeholder="Kimlik / Pasaport No" value={authForm.idNumber} onChange={(e) => setAuthForm({ ...authForm, idNumber: e.target.value })} style={{ padding: 9 }} />
                  <input required placeholder="Telefon" value={authForm.phone} onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })} style={{ padding: 9 }} />
                  <input required type="email" placeholder="E-posta" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} style={{ padding: 9 }} />
                  <input required type="password" placeholder="Şifre" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} style={{ padding: 9 }} />
                  {authForm.accountType === 'corporate_seller' && (
                    <>
                      <input required placeholder="Şirket / Galeri Adı" value={authForm.companyName} onChange={(e) => setAuthForm({ ...authForm, companyName: e.target.value })} style={{ padding: 9 }} />
                      <input required placeholder="Kategoriler" value={authForm.sellerCategories} onChange={(e) => setAuthForm({ ...authForm, sellerCategories: e.target.value })} style={{ padding: 9 }} />
                    </>
                  )}
                  <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" checked={authForm.acceptedKvkk} onChange={(e) => setAuthForm({ ...authForm, acceptedKvkk: e.target.checked })} />
                    <span onClick={(e) => { e.preventDefault(); setKvkkPreviewOpen(!kvkkPreviewOpen); }} style={{ textDecoration: 'underline', cursor: 'pointer' }}>KVKK onaylıyorum</span>
                  </label>
                  {kvkkPreviewOpen && <div style={{ fontSize: 11, background: '#f8fafc', padding: 8, maxHeight: 90, overflowY: 'auto' }}>{LEGAL_DOCS.kvkk.content}</div>}
                  <button type="submit" style={{ background: '#1e293b', color: '#facc15', border: 'none', padding: 10, borderRadius: 6, fontWeight: 800 }}>2. Adım →</button>
                </>
              ) : (
                <>
                  <label style={{ fontSize: 12 }}>Kimlik Ön Yüzü: <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0] || null; setIdDocFile(f); if (f) setIdPreview(URL.createObjectURL(f)); }} required /></label>
                  {idPreview && <img src={idPreview} style={{ height: 80, objectFit: 'contain' }} />}
                  <label style={{ fontSize: 12 }}>Selfie: <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0] || null; setSelfieFile(f); if (f) setSelfiePreview(URL.createObjectURL(f)); }} required /></label>
                  {selfiePreview && <img src={selfiePreview} style={{ height: 80, objectFit: 'contain' }} />}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => setRegisterStep(1)} style={{ flex: 1, padding: 9 }}>← Geri</button>
                    <button type="submit" disabled={submitting} style={{ flex: 2, background: '#16a34a', color: '#fff', border: 'none', padding: 9, borderRadius: 6, fontWeight: 800 }}><CheckCircle2 size={14} /> Tamamla</button>
                  </div>
                </>
              )
            ) : (
              <>
                <input required type="email" placeholder="E-posta" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} style={{ padding: 9 }} />
                <input required type="password" placeholder="Şifre" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} style={{ padding: 9 }} />
                <button type="submit" disabled={submitting} style={{ background: '#1e293b', color: '#facc15', border: 'none', padding: 10, borderRadius: 6, fontWeight: 800 }}>Giriş Yap</button>
              </>
            )}
          </form>
        </div>
      )}

      {showAddModal && token && <ListingCreateModal token={token} userBalance={user?.walletBalance || 0} categoryTree={CATEGORY_TREE} onClose={() => setShowAddModal(false)} onCreated={() => { fetchListings(); fetchUserData(token); }} />}
    </div>
  );
}