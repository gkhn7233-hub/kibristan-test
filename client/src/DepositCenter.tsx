import { useEffect, useState, type FormEvent } from 'react';
import {
  CreditCard, Building2, ShieldCheck, Lock, Copy, Check, Receipt, CheckCircle2, Clock, AlertCircle, ArrowRightLeft, Car
} from 'lucide-react';

const API_URL = 'https://kibristan-test.onrender.com';

type CurrencyCode = 'GBP' | 'TRY' | 'EUR' | 'USD';

const FX_RATES: Record<CurrencyCode, number> = {
  GBP: 1,
  TRY: 44.5,
  EUR: 1.19,
  USD: 1.28
};

const FX_SYMBOLS: Record<CurrencyCode, string> = {
  GBP: '£',
  TRY: '₺',
  EUR: '€',
  USD: '$'
};

const CURRENCY_META: Record<CurrencyCode, { title: string; badge: string }> = {
  TRY: { title: 'Türk Lirası (TRY)', badge: '₺ TL' },
  GBP: { title: 'İngiliz Sterlini (GBP)', badge: '£ GBP' },
  EUR: { title: 'Euro (EUR)', badge: '€ EURO' },
  USD: { title: 'Amerikan Doları (USD)', badge: '$ DOLAR' }
};

const KKTC_BANKS = [
  { name: 'Kıbrıs İktisat Bankası Ltd.', iban: 'CT48 0010 0000 0000 1024 8890 12', branch: 'Lefkoşa Merkez Şube (TL / GBP / EUR / USD)' },
  { name: 'Near East Bank Ltd.', iban: 'CT82 0014 0000 0000 4412 7701 09', branch: 'Girne Çarşı Şube (Çoklu Döviz Hesabı)' },
  { name: 'Creditwest Bank Ltd.', iban: 'CT19 0012 0000 0000 9088 3310 45', branch: 'Gazimağusa Şube (Çoklu Döviz Hesabı)' },
  { name: 'T.C. Ziraat Bankası (KKTC)', iban: 'TR64 0001 0008 4200 0091 2240 18', branch: 'Lefkoşa Şubesi (TL & Döviz Transferi)' }
];

interface DepositCenterProps {
  user: any;
  token: string;
  isFullyApproved: boolean;
  transactions: any[];
  listings?: any[];
  initialListing?: any | null;
  onRefresh: () => void;
}

export function DepositCenter({
  user,
  token,
  isFullyApproved,
  transactions,
  listings = [],
  initialListing = null,
  onRefresh
}: DepositCenterProps) {
  const [tab, setTab] = useState<'card' | 'wire'>('card');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('TRY');
  const [selectedListingId, setSelectedListingId] = useState<string>(initialListing?.id || '');
  const [roleMode, setRoleMode] = useState<'buyer' | 'seller'>('buyer');
  const [amountInput, setAmountInput] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const [cardHolder, setCardHolder] = useState(user.fullName.toUpperCase());
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [step3ds, setStep3ds] = useState(false);
  const [smsCode, setSmsCode] = useState('');

  const [selectedBank, setSelectedBank] = useState(KKTC_BANKS[0]);
  const [senderName, setSenderName] = useState(user.fullName);
  const [copiedIban, setCopiedIban] = useState(false);
  const [receiptTx, setReceiptTx] = useState<any | null>(null);

  const activeAuctions = listings.filter((l) => l.type === 'auction' && l.status === 'active');
  const chosenListing = activeAuctions.find((l) => l.id === selectedListingId) || null;

  const refCode = `KBR-${user.id.slice(-5)}`;
  const activeSymbol = FX_SYMBOLS[selectedCurrency];
  const activeRate = FX_RATES[selectedCurrency];
  const numericAmount = Number(amountInput) || 0;
  const convertedGbp = Math.round((numericAmount / activeRate) * 100) / 100;

  // Seçilen ürüne göre gereken GBP tutarını aktif para birimine çevir
  const getProductRequiredInCurrency = (item: any, mode: 'buyer' | 'seller', curr: CurrencyCode) => {
    if (!item || !item.escrowTerms) return '';
    const gbpNeeded = mode === 'buyer' ? item.escrowTerms.buyerDepositGbp : item.escrowTerms.sellerBlockGbp;
    const converted = Math.ceil(gbpNeeded * FX_RATES[curr]);
    return String(converted);
  };

  useEffect(() => {
    if (initialListing) {
      setSelectedListingId(initialListing.id);
      setAmountInput(getProductRequiredInCurrency(initialListing, 'buyer', selectedCurrency));
    }
  }, [initialListing]);

  const handleCurrencyChange = (curr: CurrencyCode) => {
    setSelectedCurrency(curr);
    setStep3ds(false);
    if (chosenListing) {
      setAmountInput(getProductRequiredInCurrency(chosenListing, roleMode, curr));
    }
  };

  const handleSelectProduct = (listingId: string, nextRole = roleMode) => {
    setSelectedListingId(listingId);
    if (!listingId) {
      setAmountInput('');
      return;
    }
    const found = activeAuctions.find((l) => l.id === listingId);
    if (found) {
      setAmountInput(getProductRequiredInCurrency(found, nextRole, selectedCurrency));
    }
  };

  const formatCardInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiryInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleCardProceed = (e: FormEvent) => {
    e.preventDefault();
    if (!isFullyApproved) return;
    if (numericAmount <= 0) {
      alert('Lütfen yatırılacak tutarı girin.');
      return;
    }
    if (cardNumber.replace(/\s/g, '').length < 16) {
      alert('Lütfen 16 haneli kart numaranızı eksiksiz girin.');
      return;
    }
    setStep3ds(true);
  };

  const handleConfirm3ds = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cleanDigits = cardNumber.replace(/\s/g, '');
      const brand = cleanDigits.startsWith('4') ? 'VISA' : cleanDigits.startsWith('5') ? 'Mastercard' : 'Banka/Kredi Kartı';
      const res = await fetch(`${API_URL}/api/wallet/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          currency: selectedCurrency,
          originalAmount: numericAmount,
          paymentType: 'card_3ds',
          details: { cardLast4: cleanDigits.slice(-4), cardBrand: brand }
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Ödeme tamamlanamadı.');
        return;
      }
      setStep3ds(false);
      setSmsCode('');
      setCardNumber('');
      setExpiry('');
      setCvv('');
      setAmountInput('');
      setReceiptTx(data.transaction);
      onRefresh();
    } finally {
      setLoading(false);
    }
  };

  const handleWireSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isFullyApproved) return;
    if (numericAmount <= 0) {
      alert('Lütfen havale tutarını girin.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/wallet/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          currency: selectedCurrency,
          originalAmount: numericAmount,
          paymentType: 'bank_wire',
          details: {
            bankName: selectedBank.name,
            referenceCode: refCode,
            senderName
          }
        })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Havale bildirimi gönderilemedi.');
        return;
      }
      setAmountInput('');
      setReceiptTx(data.transaction);
      onRefresh();
    } finally {
      setLoading(false);
    }
  };

  const copyIban = () => {
    navigator.clipboard.writeText(selectedBank.iban);
    setCopiedIban(true);
    setTimeout(() => setCopiedIban(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {!isFullyApproved && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 14, borderRadius: 8, fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertCircle size={20} />
          <div>
            <strong>Finansal İşlem Kilidi Aktif:</strong> E-posta doğrulamanız ve Kimlik–Yüz eşleşmeniz onaylanmadan depozito yatıramazsınız.
          </div>
        </div>
      )}

      {/* ÜST ÖZET KARTLARI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#fff', borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>Kullanılabilir Teminat Bakiyesi</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#4ade80', margin: '6px 0' }}>£{user.walletBalance.toLocaleString()}</div>
          <div style={{ fontSize: 11, color: '#cbd5e1' }}>
            ≈ ₺{Math.round(user.walletBalance * 44.5).toLocaleString('tr-TR')} • €{Math.round(user.walletBalance * 1.19).toLocaleString('tr-TR')} • ${Math.round(user.walletBalance * 1.28).toLocaleString('tr-TR')}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>İhalelerde Bloke Teminat</div>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#d97706', margin: '6px 0' }}>£{user.lockedDeposit.toLocaleString()}</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>İhale kazanılmazsa kesintisiz cüzdana iade edilir</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 12, color: '#64748b' }}>Ürüne Özel Kademeli Teminat</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: '8px 0 4px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={18} color="#16a34a" /> TL • Sterlin • Euro • Dolar
          </div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Sabit teminat yoktur; her ürünün kendi değer kademesine göre tutar yatırılır.</div>
        </div>
      </div>

      {/* ANA ÖDEME PANELİ */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden', opacity: isFullyApproved ? 1 : 0.55 }}>
        <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
          <button
            type="button"
            onClick={() => { setTab('card'); setStep3ds(false); }}
            style={{
              flex: 1,
              padding: '14px 16px',
              border: 'none',
              background: tab === 'card' ? '#fff' : 'transparent',
              borderBottom: tab === 'card' ? '3px solid #2563eb' : '3px solid transparent',
              fontWeight: 800,
              fontSize: 13,
              color: tab === 'card' ? '#1d4ed8' : '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            <CreditCard size={17} /> Kredi / Banka Kartı (3D Secure — Anında Geçer)
          </button>
          <button
            type="button"
            onClick={() => setTab('wire')}
            style={{
              flex: 1,
              padding: '14px 16px',
              border: 'none',
              background: tab === 'wire' ? '#fff' : 'transparent',
              borderBottom: tab === 'wire' ? '3px solid #2563eb' : '3px solid transparent',
              fontWeight: 800,
              fontSize: 13,
              color: tab === 'wire' ? '#1d4ed8' : '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            <Building2 size={17} /> KKTC Banka Havalesi / EFT (Sıfır Komisyon)
          </button>
        </div>

        <div style={{ padding: 22 }}>
          {/* 1. ADIM: PARA BİRİMİ SEÇİMİ */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
              1. Ödeme Yapacağınız Para Birimini Seçin (TL / Sterlin / Euro / Dolar)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
              {(['TRY', 'GBP', 'EUR', 'USD'] as CurrencyCode[]).map((code) => {
                const isSelected = selectedCurrency === code;
                return (
                  <button
                    type="button"
                    key={code}
                    disabled={!isFullyApproved}
                    onClick={() => handleCurrencyChange(code)}
                    style={{
                      padding: '11px 12px',
                      borderRadius: 8,
                      border: isSelected ? '2px solid #1d4ed8' : '1px solid #cbd5e1',
                      background: isSelected ? '#eff6ff' : '#fff',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2
                    }}
                  >
                    <span style={{ fontWeight: 900, fontSize: 14, color: isSelected ? '#1d4ed8' : '#0f172a' }}>
                      {CURRENCY_META[code].badge}
                    </span>
                    <span style={{ fontSize: 11, color: '#64748b' }}>{CURRENCY_META[code].title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. ADIM: ÜRÜNE GÖRE OTOMATİK HESAPLA VEYA TUTAR YAZ */}
          <div style={{ marginBottom: 20, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
              <Car size={15} color="#2563eb" /> 2. Ürüne Göre Teminat Hesapla veya Yatırılacak Tutarı Girin
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>İlgili Ürün / İhale Seçimi (İsteğe Bağlı)</div>
                <select
                  disabled={!isFullyApproved}
                  value={selectedListingId}
                  onChange={(e) => handleSelectProduct(e.target.value)}
                  style={{ width: '100%', padding: 10, background: '#fff', fontWeight: 600 }}
                >
                  <option value="">— Serbest Tutar Girişi (Kendim Yazacağım) —</option>
                  {activeAuctions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id} • {item.title} (£{item.priceGbp.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {chosenListing && (
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>İşlem Rolünüz</div>
                  <select
                    disabled={!isFullyApproved}
                    value={roleMode}
                    onChange={(e) => {
                      const next = e.target.value as 'buyer' | 'seller';
                      setRoleMode(next);
                      handleSelectProduct(chosenListing.id, next);
                    }}
                    style={{ width: '100%', padding: 10, background: '#fff', fontWeight: 600 }}
                  >
                    <option value="buyer">Alıcı Olarak Teklif Vereceğim (%{chosenListing.escrowTerms?.buyerDepositRatePct} Depozito)</option>
                    <option value="seller">Satıcı Olarak İhale Açacağım (%{chosenListing.escrowTerms?.sellerBlockRatePct} Blokaj)</option>
                  </select>
                </div>
              )}

              <div>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>
                  Yatırılacak Tutar ({activeSymbol} {selectedCurrency}) *
                </div>
                <input
                  type="number"
                  min={1}
                  step="any"
                  disabled={!isFullyApproved}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder={`Örn: Ürüne göre ${activeSymbol} tutarını yazın`}
                  style={{ width: '100%', padding: 10, fontWeight: 800, fontSize: 14, background: '#fff' }}
                />
              </div>
            </div>

            {chosenListing && chosenListing.escrowTerms && (
              <div style={{ fontSize: 11.5, color: '#1e3a8a', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '7px 10px', borderRadius: 6, marginBottom: 8 }}>
                <strong>{chosenListing.title}</strong> ({chosenListing.escrowTerms.tierName}) için{' '}
                {roleMode === 'buyer'
                  ? `Alıcı Katılım Depozitosu %${chosenListing.escrowTerms.buyerDepositRatePct} (£${chosenListing.escrowTerms.buyerDepositGbp.toLocaleString()})`
                  : `Satıcı Yükleme Blokajı %${chosenListing.escrowTerms.sellerBlockRatePct} (£${chosenListing.escrowTerms.sellerBlockGbp.toLocaleString()})`}{' '}
                olarak hesaplandı.
              </div>
            )}

            {numericAmount > 0 && (
              <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6, padding: '9px 12px', fontSize: 12, color: '#166534', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ArrowRightLeft size={15} />
                  Ödenecek Tutar: <strong>{activeSymbol}{numericAmount.toLocaleString('tr-TR')} ({selectedCurrency})</strong>
                  {selectedCurrency !== 'GBP' && ` • Kur: £1 = ${activeSymbol}${activeRate}`}
                </span>
                <span style={{ fontSize: 13 }}>
                  Cüzdanınıza Geçecek Teminat: <strong>£{convertedGbp.toLocaleString('tr-TR')} GBP</strong>
                </span>
              </div>
            )}
          </div>

          {tab === 'card' ? (
            !step3ds ? (
              <form onSubmit={handleCardProceed} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22, alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Kart Üzerindeki Ad Soyad</label>
                    <input required disabled={!isFullyApproved} value={cardHolder} onChange={(e) => setCardHolder(e.target.value.toUpperCase())} style={{ width: '100%', padding: 10 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Kart Numarası (16 Hane)</label>
                    <input
                      required
                      disabled={!isFullyApproved}
                      placeholder="4543 •••• •••• ••••"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                      style={{ width: '100%', padding: 10, letterSpacing: 1.5, fontWeight: 700 }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Son Kullanma (AA/YY)</label>
                      <input required disabled={!isFullyApproved} placeholder="09/29" value={expiry} onChange={(e) => setExpiry(formatExpiryInput(e.target.value))} style={{ width: '100%', padding: 10 }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Güvenlik Kodu (CVV)</label>
                      <input required disabled={!isFullyApproved} maxLength={3} placeholder="•••" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))} style={{ width: '100%', padding: 10 }} />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={!isFullyApproved || numericAmount <= 0}
                    style={{ background: isFullyApproved && numericAmount > 0 ? '#16a34a' : '#94a3b8', color: '#fff', border: 'none', padding: 12, borderRadius: 6, fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  >
                    <Lock size={16} />
                    {numericAmount > 0
                      ? `3D Secure ile ${activeSymbol}${numericAmount.toLocaleString('tr-TR')} (${selectedCurrency}) Öde`
                      : 'Önce Yatırılacak Tutarı Girin'}
                  </button>
                </div>

                <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)', color: '#fff', borderRadius: 14, padding: 22, minHeight: 195, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 14px 30px rgba(15, 23, 42, 0.25)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: '#93c5fd' }}>KIBRISTAN ESCROW ({selectedCurrency})</span>
                    <span style={{ fontSize: 14, fontWeight: 900 }}>{cardNumber.startsWith('4') ? 'VISA' : cardNumber.startsWith('5') ? 'MASTERCARD' : '3D SECURE'}</span>
                  </div>
                  <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: 2.5, margin: '18px 0' }}>
                    {cardNumber || '•••• •••• •••• ••••'}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>KART SAHİBİ</div>
                      <div style={{ fontWeight: 700 }}>{cardHolder || 'AD SOYAD'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>SKT</div>
                      <div style={{ fontWeight: 700 }}>{expiry || 'AA/YY'}</div>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirm3ds} style={{ maxWidth: 420, margin: '0 auto', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 15, color: '#0f172a' }}>3D Secure Banka SMS Doğrulaması</strong>
                  <span style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 4 }}>256-BIT SSL</span>
                </div>
                <div style={{ fontSize: 12.5, color: '#475569' }}>
                  <strong>{user.phone}</strong> numaralı telefonunuza gönderilen 6 haneli tek kullanımlık şifreyi girin.
                </div>
                <div style={{ background: '#fff', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div>İşyeri: <strong>KIBRISTAN.COM EMANET HESABI</strong></div>
                  <div>Karttan Çekilecek Tutar: <strong>{activeSymbol}{numericAmount.toLocaleString('tr-TR')} ({selectedCurrency})</strong></div>
                  <div>Teminat Karşılığı: <strong style={{ color: '#16a34a' }}>£{convertedGbp.toLocaleString('tr-TR')} GBP</strong></div>
                </div>
                <input
                  required
                  maxLength={6}
                  placeholder="6 Haneli SMS Şifresi"
                  value={smsCode}
                  onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, ''))}
                  style={{ padding: 11, fontSize: 16, fontWeight: 800, textAlign: 'center', letterSpacing: 4 }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => setStep3ds(false)} style={{ flex: 1, padding: 10, borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700 }}>
                    Vazgeç
                  </button>
                  <button type="submit" disabled={loading} style={{ flex: 2, padding: 10, borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 800 }}>
                    {loading ? 'Onaylanıyor...' : 'Ödemeyi Onayla'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <form onSubmit={handleWireSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                {KKTC_BANKS.map((bank) => (
                  <div
                    key={bank.name}
                    onClick={() => setSelectedBank(bank)}
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      border: selectedBank.name === bank.name ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: selectedBank.name === bank.name ? '#eff6ff' : '#fff',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{bank.name}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{bank.branch}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>ALICI HESAP ADI ({selectedCurrency} HESABI)</div>
                    <strong>KIBRISTAN EMANET HİZMETLERİ LTD.</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>AÇIKLAMAYA YAZILACAK REFERANS KODU</div>
                    <strong style={{ background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: 4 }}>{refCode}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                  <code style={{ fontWeight: 800, fontSize: 13 }}>{selectedBank.iban}</code>
                  <button type="button" onClick={copyIban} style={{ background: '#1e293b', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: 4, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {copiedIban ? <><Check size={13} /> Kopyalandı</> : <><Copy size={13} /> IBAN Kopyala</>}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Havale Yapan Hesap Sahibinin Adı Soyadı</label>
                <input required disabled={!isFullyApproved} value={senderName} onChange={(e) => setSenderName(e.target.value)} style={{ width: '100%', padding: 10 }} />
              </div>

              <button
                type="submit"
                disabled={!isFullyApproved || loading || numericAmount <= 0}
                style={{ background: isFullyApproved && numericAmount > 0 ? '#1d4ed8' : '#94a3b8', color: '#fff', border: 'none', padding: 12, borderRadius: 6, fontWeight: 800, fontSize: 13 }}
              >
                {loading
                  ? 'Bildirim Kaydediliyor...'
                  : numericAmount > 0
                  ? `${activeSymbol}${numericAmount.toLocaleString('tr-TR')} (${selectedCurrency} ≈ £${convertedGbp}) Havale / EFT Bildirimi Gönder`
                  : 'Önce Havale Tutarını Girin'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* HESAP HAREKETLERİ & MAKBUZ LİSTESİ */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: 18 }}>
        <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Receipt size={17} color="#2563eb" /> Depozito Yatırma & Döviz İşlem Geçmişi
        </h3>
        {transactions.length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#64748b' }}>Henüz finansal işlem kaydınız bulunmuyor.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: 10 }}>Makbuz No</th>
                  <th style={{ padding: 10 }}>Ödeme Kanalı</th>
                  <th style={{ padding: 10 }}>Ödenen Tutar</th>
                  <th style={{ padding: 10 }}>Teminat Karşılığı (£)</th>
                  <th style={{ padding: 10 }}>Durum</th>
                  <th style={{ padding: 10 }}>Dekont</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 10, fontWeight: 700 }}>{tx.id}</td>
                    <td style={{ padding: 10 }}>{tx.type} — <span style={{ color: '#64748b' }}>{tx.provider}</span></td>
                    <td style={{ padding: 10, fontWeight: 700 }}>
                      {tx.paidSymbol || '£'}{(tx.paidAmount ?? tx.amountGbp).toLocaleString('tr-TR')} ({tx.paidCurrency || 'GBP'})
                    </td>
                    <td style={{ padding: 10, fontWeight: 800, color: '#16a34a' }}>£{tx.amountGbp.toLocaleString('tr-TR')}</td>
                    <td style={{ padding: 10 }}>
                      {tx.status === 'completed' ? (
                        <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: 4, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle2 size={12} /> Onaylandı
                        </span>
                      ) : tx.status === 'pending' ? (
                        <span style={{ background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: 4, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} /> Finans Onayında
                        </span>
                      ) : (
                        <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>Reddedildi</span>
                      )}
                    </td>
                    <td style={{ padding: 10 }}>
                      <button onClick={() => setReceiptTx(tx)} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '4px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                        Makbuz Gör
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RESMİ TEMİNAT MAKBUZU MODALI */}
      {receiptTx && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 90 }}>
          <div style={{ background: '#fff', maxWidth: 450, width: '100%', borderRadius: 10, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ textAlign: 'center', borderBottom: '1px dashed #cbd5e1', paddingBottom: 12 }}>
              <div style={{ fontWeight: 900, fontSize: 18 }}>kıbrıstan.com</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>ELEKTRONİK TEMİNAT & EMANET MAKBUZU</div>
            </div>
            <div style={{ fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Makbuz No:</span><strong>{receiptTx.id}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tarih:</span><strong>{new Date(receiptTx.createdAt).toLocaleString('tr-TR')}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Üye Adı:</span><strong>{user.fullName}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Kanal:</span><strong>{receiptTx.provider}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Referans:</span><strong>{receiptTx.reference}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Ödenen Tutar:</span>
                <strong>{receiptTx.paidSymbol || '£'}{(receiptTx.paidAmount ?? receiptTx.amountGbp).toLocaleString('tr-TR')} ({receiptTx.paidCurrency || 'GBP'})</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, borderTop: '1px solid #e2e8f0', paddingTop: 8, marginTop: 4 }}>
                <span>Cüzdana İşlenen Teminat:</span><strong style={{ color: '#16a34a' }}>£{receiptTx.amountGbp.toLocaleString('tr-TR')} GBP</strong>
              </div>
            </div>
            <button onClick={() => setReceiptTx(null)} style={{ background: '#0f172a', color: '#fff', border: 'none', padding: 10, borderRadius: 6, fontWeight: 700, marginTop: 6 }}>
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}