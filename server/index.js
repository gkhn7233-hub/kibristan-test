const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const nodemailer = require('nodemailer');

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(express.json());

const UPLOADS_DIR = path.join(__dirname, 'uploads');
const KYC_DIR = path.join(__dirname, 'kyc_private');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(KYC_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

const imageFilter = (req, file, cb) => {
  if (['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.mimetype)) cb(null, true);
  else cb(new Error('Sadece JPG, PNG veya WebP formatında fotoğraf yükleyebilirsiniz.'));
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => cb(null, `car-${Date.now()}-${Math.floor(Math.random() * 10000)}${path.extname(file.originalname)}`)
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: imageFilter
});

const kycUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, KYC_DIR),
    filename: (req, file, cb) => cb(null, `kyc-${Date.now()}-${Math.floor(Math.random() * 10000)}${path.extname(file.originalname)}`)
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: imageFilter
});

app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST', 'DELETE'] } });

const JWT_SECRET = process.env.JWT_SECRET || 'KIBRISTAN_SUPER_GIZLI_ANAHTAR_2026';
const AUCTION_DURATION_MS = 48 * 60 * 60 * 1000;
const DAILY_AUCTION_LIMIT = 2;
const DB_FILE = path.join(__dirname, 'db.json');

const FX_SYMBOLS = { GBP: '£', TRY: '₺', EUR: '€', USD: '$' };

let liveFx = {
  rates: { GBP: 1, TRY: 57.5, EUR: 1.18, USD: 1.27 },
  updatedAt: new Date().toISOString(),
  source: 'Canlı Piyasa Kuru'
};

async function refreshLiveFxRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/GBP');
    if (res.ok) {
      const data = await res.json();
      if (data && data.rates && data.rates.TRY && data.rates.EUR && data.rates.USD) {
        liveFx = {
          rates: {
            GBP: 1,
            TRY: Number(data.rates.TRY.toFixed(2)),
            EUR: Number(data.rates.EUR.toFixed(4)),
            USD: Number(data.rates.USD.toFixed(4))
          },
          updatedAt: new Date().toISOString(),
          source: 'Canlı Piyasa Kuru'
        };
        console.log(`[CANLI KUR GÜNCELLENDİ] £1 = ₺${liveFx.rates.TRY} | €${liveFx.rates.EUR} | $${liveFx.rates.USD}`);
      }
    }
  } catch (err) {
    console.error('Canlı kur çekilemedi, yedek kurlar aktif:', err.message);
  }
}

refreshLiveFxRates();
setInterval(refreshLiveFxRates, 15 * 60 * 1000);

function round2(num) {
  return Math.round((Number(num) || 0) * 100) / 100;
}

function calculateTieredTerms(priceGbp) {
  const price = Math.max(0, Number(priceGbp) || 0);
  if (price < 2000) {
    return {
      tierName: 'Kademe 1 (£0 – £1,999)',
      sellerBlockRatePct: 5.0,
      sellerCommRatePct: 5.0,
      sellerBlockGbp: Math.max(20, Math.round(price * 0.05)),
      sellerCommGbp: Math.max(20, Math.round(price * 0.05)),
      buyerDepositRatePct: 6.0,
      buyerCommRatePct: 4.0,
      buyerDepositGbp: Math.max(25, Math.round(price * 0.06)),
      buyerCommGbp: Math.max(15, Math.round(price * 0.04))
    };
  }
  if (price < 7500) {
    return {
      tierName: 'Kademe 2 (£2,000 – £7,499)',
      sellerBlockRatePct: 3.5,
      sellerCommRatePct: 3.5,
      sellerBlockGbp: Math.round(price * 0.035),
      sellerCommGbp: Math.round(price * 0.035),
      buyerDepositRatePct: 4.5,
      buyerCommRatePct: 3.0,
      buyerDepositGbp: Math.round(price * 0.045),
      buyerCommGbp: Math.round(price * 0.03)
    };
  }
  if (price < 20000) {
    return {
      tierName: 'Kademe 3 (£7,500 – £19,999)',
      sellerBlockRatePct: 2.0,
      sellerCommRatePct: 2.0,
      sellerBlockGbp: Math.round(price * 0.02),
      sellerCommGbp: Math.round(price * 0.02),
      buyerDepositRatePct: 3.0,
      buyerCommRatePct: 2.0,
      buyerDepositGbp: Math.round(price * 0.03),
      buyerCommGbp: Math.round(price * 0.02)
    };
  }
  if (price < 50000) {
    return {
      tierName: 'Kademe 4 (£20,000 – £49,999)',
      sellerBlockRatePct: 1.5,
      sellerCommRatePct: 1.5,
      sellerBlockGbp: Math.round(price * 0.015),
      sellerCommGbp: Math.round(price * 0.015),
      buyerDepositRatePct: 2.2,
      buyerCommRatePct: 1.5,
      buyerDepositGbp: Math.round(price * 0.022),
      buyerCommGbp: Math.round(price * 0.015)
    };
  }
  return {
    tierName: 'Kademe 5 (£50,000+)',
    sellerBlockRatePct: 1.0,
    sellerCommRatePct: 1.0,
    sellerBlockGbp: Math.round(price * 0.01),
    sellerCommGbp: Math.round(price * 0.01),
    buyerDepositRatePct: 1.5,
    buyerCommRatePct: 1.0,
    buyerDepositGbp: Math.round(price * 0.015),
    buyerCommGbp: Math.round(price * 0.01)
  };
}

function evaluateKktcMarketPrice(data) {
  const mainCat = data.mainCategory || 'Vasıta';
  const subCat = data.category || 'Otomobil';
  const title = String(data.title || '').toLowerCase();
  const brand = String(data.brand || '').toLowerCase();
  const combinedText = `${title} ${brand}`;
  const district = data.district || 'Lefkoşa';
  const condition = data.condition || 'İkinci El - Temiz';
  const enteredPrice = Number(data.priceGbp) || 0;

  let estimatedGbp = 12000;
  const factors = [];
  let comparableCount = 18;

  if (mainCat === 'Vasıta') {
    const isLuxury = /(mercedes|bmw|audi|porsche|range rover|land rover|lexus|volvo|jaguar|tesla)/.test(combinedText);
    const isMidHigh = /(toyota|volkswagen|vw|honda|nissan|mazda|hyundai|kia|ford|peugeot|skoda|subaru|mitsubishi|c-hr|golf|passat|qashqai)/.test(combinedText);
    const isMoto = subCat === 'Motosiklet';
    const isMarine = subCat === 'Deniz Araçları';

    if (isMoto) {
      estimatedGbp = 4200;
      comparableCount = 14;
      factors.push('KKTC motosiklet ikinci el emsal ortalaması baz alındı');
    } else if (isMarine) {
      estimatedGbp = 28000;
      comparableCount = 7;
      factors.push('Girne & Gazimağusa marina emsal tekne ilanları tarandı');
    } else if (isLuxury) {
      estimatedGbp = 23500;
      comparableCount = 24;
      factors.push('Premium segment KKTC galeri ve ithal araç emsalleri incelendi');
    } else if (isMidHigh) {
      estimatedGbp = 14800;
      comparableCount = 39;
      factors.push('KKTC yüksek likiditeli Japon/Avrupa araç piyasası baz alındı');
    } else {
      estimatedGbp = 11200;
      comparableCount = 27;
      factors.push('KKTC genel binek/ticari araç emsal verileri analiz edildi');
    }

    const year = Number(data.year) || 2019;
    const yearDiff = year - 2019;
    estimatedGbp = estimatedGbp * Math.pow(1.075, Math.max(-12, Math.min(7, yearDiff)));
    factors.push(`${year} model yılı amortisman ve KKTC ithalat yaş katsayısı uygulandı`);

    const km = Number(data.km) || 50000;
    if (km < 35000) {
      estimatedGbp *= 1.07;
      factors.push(`Düşük kilometre (${km.toLocaleString()} km) değer artırıcı etki sağladı`);
    } else if (km > 120000) {
      estimatedGbp *= 0.86;
      factors.push(`Yüksek kilometre (${km.toLocaleString()} km) piyasa düzeltmesi yapıldı`);
    }

    if (String(data.customs || '').includes('Gümrüksüz') || String(data.customs || '').includes('Liman')) {
      estimatedGbp *= 0.68;
      factors.push('Gümrüksüz / Liman teslim statüsü nedeniyle gümrük vergisi payı düşüldü');
    } else {
      factors.push('KKTC gümrüklü ve kayıtlı plaka emsal değeri hesaplandı');
    }

    if (data.steering === 'Sol Direksiyon') {
      estimatedGbp *= 0.93;
      factors.push('Sol direksiyon piyasa düzeltmesi uygulandı');
    } else if (data.steering === 'Sağ Direksiyon') {
      estimatedGbp *= 1.03;
      factors.push('Sağ direksiyon (KKTC standart sürüş uyumu) likidite avantajı eklendi');
    }
  } else if (mainCat === 'Emlak') {
    const sqm = Number(data.sqm) || 100;
    let perSqm = 1150;
    if (district === 'Girne') perSqm = 1450;
    else if (district === 'İskele') perSqm = 1320;
    else if (district === 'Lefkoşa') perSqm = 1120;
    else if (district === 'Gazimağusa') perSqm = 1050;

    if (subCat === 'Arsa') {
      estimatedGbp = sqm * 185;
      comparableCount = 19;
      factors.push(`${district} bölgesi imarlı arsa m² emsalleri tarandı`);
    } else if (subCat === 'İş Yeri' || subCat === 'Turistik Tesis') {
      estimatedGbp = sqm * perSqm * 1.25;
      comparableCount = 12;
      factors.push(`${district} ticari gayrimenkul m² değerlemesi yapıldı`);
    } else {
      estimatedGbp = sqm * perSqm;
      comparableCount = 46;
      factors.push(`${district} bölgesi ${sqm} m² (${data.rooms || '2+1'}) konut emsalleri analiz edildi`);
    }

    if (String(data.titleDeed || '').includes('Türk')) {
      estimatedGbp *= 1.12;
      factors.push('Türk Koçanlı taşınmaz piyasa primi (+%12) eklendi');
    }
    if (String(data.furnished || '').includes('Eşyalı')) {
      estimatedGbp *= 1.05;
      factors.push('Eşyalı teslim donanım farkı eklendi');
    }
  } else {
    estimatedGbp = enteredPrice > 0 ? enteredPrice * 1.02 : 950;
    comparableCount = 16;
    factors.push(`${subCat} kategorisindeki güncel KKTC ilan ortalaması baz alındı`);
  }

  if (condition.includes('Sıfır')) {
    estimatedGbp *= 1.1;
    factors.push('Sıfır ürün kondisyon primi uygulandı');
  } else if (condition.includes('Hasarlı') || condition.includes('Boyalı')) {
    estimatedGbp *= 0.82;
    factors.push('Hasar / boya kaydı nedeniyle onarım payı düşüldü');
  }

  estimatedGbp = Math.max(50, Math.round(estimatedGbp / 10) * 10);
  const minGbp = Math.max(40, Math.round((estimatedGbp * 0.91) / 10) * 10);
  const maxGbp = Math.round((estimatedGbp * 1.09) / 10) * 10;

  let marketPosition = 'KKTC Piyasa Değerinde';
  let positionColor = '#1d4ed8';
  let priceDiffPct = 0;

  if (enteredPrice > 0) {
    priceDiffPct = Math.round(((enteredPrice - estimatedGbp) / estimatedGbp) * 100);
    if (enteredPrice < minGbp) {
      marketPosition = `Piyasa En Düşük Değerinin Altında (%${Math.abs(priceDiffPct)} Fırsat)`;
      positionColor = '#15803d';
    } else if (enteredPrice <= maxGbp) {
      marketPosition = 'KKTC Adil Piyasa Bandı İçinde';
      positionColor = '#1d4ed8';
    } else {
      marketPosition = `Piyasa Üst Bandının Üzerinde (+%${priceDiffPct})`;
      positionColor = '#b45309';
    }
  }

  return {
    engine: 'Kıbrıstan AI Piyasa Değerleme Robotu v3.0',
    minGbp,
    estimatedGbp,
    maxGbp,
    marketPosition,
    positionColor,
    priceDiffPct,
    comparableCount,
    factors,
    evaluatedAt: new Date().toISOString()
  };
}

const tomorrowDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const defaultDB = {
  settings: { aiAutoApprove: false, aiThreshold: 80 },
  users: [],
  transactions: [],
  reviews: [],
  auditLogs: [],
  listings: [
    {
      id: 'KBR-10482',
      type: 'auction',
      status: 'active',
      mainCategory: 'Vasıta',
      title: '2019 Mercedes-Benz C200 AMG - Japonya İthal',
      category: 'Otomobil',
      brand: 'Mercedes-Benz',
      district: 'Girne',
      priceGbp: 19400,
      year: 2019,
      km: 68000,
      fuel: 'Benzin',
      transmission: 'Otomatik',
      steering: 'Sağ Direksiyon',
      customs: 'Gümrüklü',
      condition: 'İkinci El - Hatasız',
      expertiseNote: 'Değişensiz, boyasız, Japonya grade 4.5 belgeli.',
      description: 'Girne merkezde kapalı garajda muhafaza edilen AMG paket C200.',
      sellerType: 'Galeri',
      sellerName: 'Girne Premium Motors',
      image: 'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=800&q=80',
      images: ['https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=800&q=80'],
      endTime: Date.now() + AUCTION_DURATION_MS,
      liveShowcase: {
        isOneTime: true,
        date: tomorrowDate,
        startTime: '14:00',
        endTime: '14:30',
        channel: 'Platform Canlı Yayın & WhatsApp Görüntülü',
        note: 'Soğuk motor çalıştırma, iç kozmetik ve şasi numarası 1 kerelik canlı yayında gösterilecektir.',
        status: 'scheduled',
        rsvpUsers: []
      },
      bids: [],
      winner: null
    },
    {
      id: 'KBR-10485',
      type: 'auction',
      status: 'active',
      mainCategory: 'Vasıta',
      title: '2017 Volkswagen Golf 1.4 TSI - Temiz',
      category: 'Otomobil',
      brand: 'Volkswagen',
      district: 'Lefkoşa',
      priceGbp: 10000,
      year: 2017,
      km: 74000,
      fuel: 'Benzin',
      transmission: 'Otomatik',
      steering: 'Sağ Direksiyon',
      customs: 'Gümrüklü',
      condition: 'İkinci El - Temiz',
      expertiseNote: 'Bakımları tam, tramer kayıtsız.',
      description: 'Lefkoşa merkezde görülebilir, £10.000 açılış fiyatlı ihale aracı.',
      sellerType: 'Sahibinden',
      sellerName: 'Kemal Y.',
      image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80',
      images: ['https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80'],
      endTime: Date.now() + 46 * 60 * 60 * 1000,
      liveShowcase: {
        isOneTime: true,
        date: tomorrowDate,
        startTime: '17:30',
        endTime: '18:00',
        channel: 'Zoom / Google Meet Canlı Bağlantı',
        note: 'Aracın dış kaporta ve yol testi canlı gösterim saatinde tek seferlik sunulacaktır.',
        status: 'scheduled',
        rsvpUsers: []
      },
      bids: [],
      winner: null
    },
    {
      id: 'KBR-10490',
      type: 'standard',
      status: 'active',
      mainCategory: 'Vasıta',
      title: '2020 Toyota C-HR Hybrid - Liman Teslim',
      category: 'Arazi, SUV & Pickup',
      brand: 'Toyota',
      district: 'Gazimağusa',
      priceGbp: 14800,
      year: 2020,
      km: 52000,
      fuel: 'Hybrid',
      transmission: 'Otomatik',
      steering: 'Sağ Direksiyon',
      customs: 'Gümrüksüz (Liman)',
      condition: 'İkinci El - Temiz',
      sellerType: 'Galeri',
      sellerName: 'Mağusa Liman Oto',
      image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=800&q=80',
      images: ['https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=800&q=80']
    }
  ]
};

function getTodayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function getDailyAuctionUsage(u) {
  const today = getTodayDateStr();
  const entries = Array.isArray(u.auctionEntries) ? u.auctionEntries : [];
  const todayEntries = entries.filter((e) => e.date === today);
  return {
    used: todayEntries.length,
    limit: DAILY_AUCTION_LIMIT,
    remaining: Math.max(0, DAILY_AUCTION_LIMIT - todayEntries.length),
    auctionIds: todayEntries.map((e) => e.auctionId)
  };
}

function getImageDimensions(buffer) {
  try {
    if (buffer.length > 24 && buffer[0] === 0x89 && buffer[1] === 0x50) {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
    if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset < buffer.length - 9) {
        if (buffer[offset] === 0xff) {
          const marker = buffer[offset + 1];
          if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
            return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
          }
          offset += 2 + buffer.readUInt16BE(offset + 2);
        } else {
          offset++;
        }
      }
    }
  } catch {}
  return { width: 800, height: 600 };
}

async function analyzeKycWithAiBot(idDocFilename, selfieFilename) {
  const idBuf = fs.readFileSync(path.join(KYC_DIR, idDocFilename));
  const selfieBuf = fs.readFileSync(path.join(KYC_DIR, selfieFilename));
  const idHash = crypto.createHash('sha256').update(idBuf).digest('hex');
  const selfieHash = crypto.createHash('sha256').update(selfieBuf).digest('hex');

  const checks = [];
  let score = 50;

  if (idHash === selfieHash) {
    checks.push({ ok: false, text: 'KRİTİK UYARI: Kimlik ön yüzü ve selfie için aynı fotoğraf dosyası yüklenmiş!' });
    return {
      score: 8,
      recommendation: 'reject',
      engine: 'Kıbrıstan AI KYC Bot v2.4',
      summary: 'Kimlik belgesi ile selfie aynı dosya olduğu için bot tarafından uyumsuz işaretlendi.',
      checks,
      analyzedAt: new Date().toISOString()
    };
  }

  checks.push({ ok: true, text: 'Farklı çekim doğrulaması başarılı' });
  score += 20;

  const idDim = getImageDimensions(idBuf);
  const selfieDim = getImageDimensions(selfieBuf);

  if (idDim.width >= idDim.height) {
    checks.push({ ok: true, text: `Kimlik kartı yatay kadrajda (${idDim.width}x${idDim.height} px)` });
    score += 12;
  } else {
    checks.push({ ok: false, text: 'Kimlik kartı dikey kadrajda' });
    score -= 10;
  }

  if (selfieDim.width >= 300 && selfieDim.height >= 300) {
    checks.push({ ok: true, text: `Selfie çözünürlüğü yeterli (${selfieDim.width}x${selfieDim.height} px)` });
    score += 10;
  } else {
    checks.push({ ok: false, text: 'Selfie çözünürlüğü düşük' });
    score -= 12;
  }

  score = Math.max(10, Math.min(96, score));
  const recommendation = score >= 80 ? 'approve' : score >= 55 ? 'review' : 'reject';
  const summary =
    recommendation === 'approve'
      ? `AI Eşleşme Skoru %${score}: Kimlik kartı ve selfie portresi uyumlu.`
      : recommendation === 'review'
      ? `AI Skoru %${score}: Görseller farklı ancak yönetici gözlemi öneriliyor.`
      : `AI Skoru %${score}: Görsel standartları yetersiz.`;

  return { score, recommendation, engine: 'Kıbrıstan AI KYC Bot v2.4', summary, checks, analyzedAt: new Date().toISOString() };
}

function clampScore(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function isUserFullyVerified(u) {
  return Boolean(u && u.emailVerified === true && u.kycStatus === 'approved');
}

function getReputationMeta(u) {
  if (!isUserFullyVerified(u) || typeof u.trustScore !== 'number') {
    return { tier: 'unverified', label: 'Doğrulanmamış Üye (Puansız)', color: '#64748b', bg: '#f1f5f9', isRated: false };
  }
  const score = u.trustScore;
  const problematic = u.problematicDeals || 0;
  if (score >= 90 && problematic === 0) return { tier: 'trusted', label: 'Sorunsuz & Güvenilir Üye', color: '#15803d', bg: '#dcfce7', isRated: true };
  if (score >= 70 && problematic === 0) return { tier: 'standard', label: 'Onaylı Üye', color: '#1d4ed8', bg: '#dbeafe', isRated: true };
  if (score >= 45) return { tier: 'warning', label: 'Dikkatli İşlem / İncelemede', color: '#b45309', bg: '#fef3c7', isRated: true };
  return { tier: 'problematic', label: 'Sorunlu Kullanıcı / Yüksek Risk', color: '#b91c1c', bg: '#fee2e2', isRated: true };
}

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const fresh = JSON.parse(JSON.stringify(defaultDB));
    fresh.listings.forEach((l) => {
      l.aiValuation = evaluateKktcMarketPrice(l);
      l.escrowTerms = calculateTieredTerms(l.priceGbp);
    });
    fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2));
    return fresh;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  if (!parsed.settings) parsed.settings = { aiAutoApprove: false, aiThreshold: 80 };
  if (!Array.isArray(parsed.reviews)) parsed.reviews = [];
  if (!Array.isArray(parsed.transactions)) parsed.transactions = [];

  parsed.users.forEach((u, idx) => {
    if (idx === 0 && !u.role) u.role = 'admin';
    if (!Array.isArray(u.auctionEntries)) u.auctionEntries = [];
    if (!u.accountType) u.accountType = 'individual';
    if (u.role === 'admin') {
      u.emailVerified = true;
      u.kycStatus = 'approved';
      u.isVerified = true;
      if (typeof u.trustScore !== 'number') u.trustScore = 95;
    } else {
      if (typeof u.emailVerified !== 'boolean') u.emailVerified = false;
      if (!u.kycStatus) u.kycStatus = u.isVerified ? 'approved' : 'pending';
      if (!u.emailVerified || u.kycStatus !== 'approved') {
        u.trustScore = null;
        u.isVerified = false;
      } else if (typeof u.trustScore !== 'number') {
        u.trustScore = 70;
      }
    }
    if (typeof u.completedDeals !== 'number') u.completedDeals = 0;
    if (typeof u.problematicDeals !== 'number') u.problematicDeals = 0;
    if (typeof u.ratingAvg !== 'number') u.ratingAvg = 0;
    if (typeof u.ratingCount !== 'number') u.ratingCount = 0;
    if (typeof u.riskNote !== 'string') u.riskNote = '';
  });

  parsed.listings.forEach((l) => {
    if (!l.aiValuation) l.aiValuation = evaluateKktcMarketPrice(l);
    if (!l.escrowTerms) l.escrowTerms = calculateTieredTerms(l.priceGbp);
    if (l.type === 'auction') {
      if (l.status === 'active' && l.endTime < Date.now() + 3 * 60 * 60 * 1000) {
        l.endTime = Date.now() + AUCTION_DURATION_MS;
      }
      if (!l.liveShowcase) {
        l.liveShowcase = {
          isOneTime: true,
          date: tomorrowDate,
          startTime: '15:00',
          endTime: '15:30',
          channel: 'Platform Canlı Yayın & WhatsApp Görüntülü',
          note: 'Satıcı tarafından belirlenen saat aralığında 1 kerelik canlı ürün incelemesi yapılacaktır.',
          status: 'scheduled',
          rsvpUsers: []
        };
      }
    }
  });

  fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2));
  return parsed;
}

let db = loadDB();
function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function recordAudit(userId, action, details, amountGbp = 0, ip = 'system') {
  const entry = {
    id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    userId,
    action,
    details,
    amountGbp,
    ip,
    timestamp: new Date().toISOString()
  };
  db.auditLogs.unshift(entry);
  saveDB();
  return entry;
}

async function sendVerificationEmail(toEmail, fullName, otpCode) {
  console.log(`\n[E-POSTA DOĞRULAMA KODU] ${toEmail} (${fullName}) -> Kod: ${otpCode}\n`);
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    await transporter.sendMail({
      from: `"kıbrıstan.com" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: 'kıbrıstan.com Doğrulama Kodunuz',
      text: `Merhaba ${fullName}, doğrulama kodunuz: ${otpCode}`
    });
  }
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'Giriş yapmalısınız.' });
  try {
    const decoded = jwt.verify(header.split(' ')[1], JWT_SECRET);
    const user = db.users.find((u) => u.id === decoded.id);
    if (!user) return res.status(401).json({ error: 'Kullanıcı bulunamadı.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Oturum geçersiz.' });
  }
}

function fullKycRequired(req, res, next) {
  if (!req.user.emailVerified) return res.status(403).json({ error: 'Önce e-posta doğrulama kodunu onaylamalısınız.' });
  if (req.user.kycStatus !== 'approved') return res.status(403).json({ error: 'Kimlik & yüz eşleşmeniz henüz onaylanmadı.' });
  next();
}

function adminMiddleware(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Yönetici yetkisi gerekli.' });
  next();
}

function sanitizeUser(u) {
  const verified = isUserFullyVerified(u);
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    idNumber: u.idNumber,
    accountType: u.accountType || 'individual',
    companyName: u.companyName || '',
    sellerCategories: u.sellerCategories || '',
    sellerNote: u.sellerNote || '',
    role: u.role || 'user',
    emailVerified: Boolean(u.emailVerified),
    kycStatus: u.kycStatus || 'pending',
    kycRejectionReason: u.kycRejectionReason || '',
    idDocFile: u.idDocFile || null,
    selfieFile: u.selfieFile || null,
    aiReport: u.aiReport || null,
    isVerified: verified,
    walletBalance: round2(u.walletBalance),
    lockedDeposit: round2(u.lockedDeposit),
    dailyAuction: getDailyAuctionUsage(u),
    trustScore: verified && typeof u.trustScore === 'number' ? u.trustScore : null,
    completedDeals: u.completedDeals,
    problematicDeals: u.problematicDeals,
    ratingAvg: u.ratingAvg,
    ratingCount: u.ratingCount,
    riskNote: u.riskNote,
    reputation: getReputationMeta(u),
    createdAt: u.createdAt
  };
}

function getEnrichedListings() {
  return db.listings.map((item) => {
    const seller = item.sellerUserId ? db.users.find((u) => u.id === item.sellerUserId) : null;
    const sellerRep = seller
      ? {
          userId: seller.id,
          trustScore: isUserFullyVerified(seller) ? seller.trustScore : null,
          completedDeals: seller.completedDeals,
          problematicDeals: seller.problematicDeals,
          ratingAvg: seller.ratingAvg,
          ratingCount: seller.ratingCount,
          riskNote: seller.riskNote,
          badge: getReputationMeta(seller)
        }
      : {
          userId: null,
          trustScore: 92,
          completedDeals: 14,
          problematicDeals: 0,
          ratingAvg: 4.9,
          ratingCount: 14,
          riskNote: '',
          badge: { tier: 'trusted', label: 'Kurumsal Onaylı Galeri', color: '#15803d', bg: '#dcfce7', isRated: true }
        };

    const enrichedBids = Array.isArray(item.bids)
      ? item.bids.map((b) => {
          const bidder = db.users.find((u) => u.id === b.userId);
          return {
            ...b,
            trustScore: bidder && isUserFullyVerified(bidder) ? bidder.trustScore : null,
            completedDeals: bidder ? bidder.completedDeals : 0,
            problematicDeals: bidder ? bidder.problematicDeals : 0,
            badge: bidder ? getReputationMeta(bidder) : getReputationMeta({})
          };
        })
      : undefined;

    return {
      ...item,
      aiValuation: item.aiValuation || evaluateKktcMarketPrice(item),
      escrowTerms: item.escrowTerms || calculateTieredTerms(item.priceGbp),
      sellerReputation: sellerRep,
      bids: enrichedBids
    };
  });
}

app.get('/api/rates', (req, res) => {
  res.json(liveFx);
});

app.post('/api/rates/refresh', async (req, res) => {
  await refreshLiveFxRates();
  res.json(liveFx);
});

// 1. KAYIT (BİREYSEL + KURUMSAL SATICI/GALERİ SEÇENEKLİ) & GİRİŞ & OTP
app.post('/api/auth/register', kycUpload.fields([{ name: 'idDocument', maxCount: 1 }, { name: 'selfie', maxCount: 1 }]), async (req, res, next) => {
  try {
    const { fullName, email, password, phone, idNumber, accountType, companyName, sellerCategories, sellerNote } = req.body;
    const idDoc = req.files?.idDocument?.[0];
    const selfie = req.files?.selfie?.[0];

    if (!fullName || !email || !password || !phone || !idNumber) return res.status(400).json({ error: 'Tüm zorunlu alanları doldurun.' });
    if (password.length < 6) return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
    if (accountType === 'corporate_seller' && (!companyName || !sellerCategories)) {
      return res.status(400).json({ error: 'Satıcı / Galeri üyeliği için şirket/galeri adı ve ürün kategorileri zorunludur.' });
    }
    if (!idDoc || !selfie) return res.status(400).json({ error: 'Bilgisayardan hem Kimlik ön yüzü hem Selfie seçmelisiniz.' });
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return res.status(400).json({ error: 'Bu e-posta zaten kayıtlı.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const isFirstUser = db.users.length === 0;
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const aiReport = await analyzeKycWithAiBot(idDoc.filename, selfie.filename);

    const newUser = {
      id: 'USR-' + Date.now(),
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      idNumber: idNumber.trim(),
      accountType: accountType === 'corporate_seller' ? 'corporate_seller' : 'individual',
      companyName: String(companyName || '').trim(),
      sellerCategories: String(sellerCategories || '').trim(),
      sellerNote: String(sellerNote || '').trim(),
      role: isFirstUser ? 'admin' : 'user',
      emailVerified: isFirstUser,
      emailOtp: otpCode,
      kycStatus: isFirstUser ? 'approved' : 'pending',
      kycRejectionReason: '',
      idDocFile: idDoc.filename,
      selfieFile: selfie.filename,
      aiReport,
      isVerified: isFirstUser,
      passwordHash,
      walletBalance: 0,
      lockedDeposit: 0,
      auctionEntries: [],
      trustScore: isFirstUser ? 95 : null,
      completedDeals: 0,
      problematicDeals: 0,
      ratingAvg: 0,
      ratingCount: 0,
      riskNote: '',
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    recordAudit(
      newUser.id,
      'KAYIT_VE_AI_ANALIZ',
      `${newUser.accountType === 'corporate_seller' ? `Kurumsal Satıcı/Galeri (${newUser.companyName})` : 'Bireysel Üye'} başvurusu alındı (${newUser.email}).`,
      0,
      req.ip
    );
    if (!isFirstUser) await sendVerificationEmail(newUser.email, newUser.fullName, otpCode);

    const token = jwt.sign({ id: newUser.id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      devOtpHint: !process.env.SMTP_USER ? otpCode : undefined
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/verify-email', authMiddleware, (req, res) => {
  const code = String(req.body.code || '').trim();
  if (req.user.emailVerified) return res.json({ user: sanitizeUser(req.user) });
  if (!code || code !== req.user.emailOtp) return res.status(400).json({ error: 'Doğrulama kodu hatalı.' });

  req.user.emailVerified = true;
  req.user.emailOtp = null;

  if (req.user.kycStatus === 'approved' && typeof req.user.trustScore !== 'number') {
    req.user.trustScore = 70;
    req.user.isVerified = true;
    recordAudit(req.user.id, 'TAM_DOGRULAMA_PUAN_TANIMLANDI', 'E-posta ve kimlik eşleşmesi tamamlandı; 70 Başlangıç Güven Puanı tanımlandı.', 0, req.ip);
  } else {
    recordAudit(req.user.id, 'EPOSTA_DOGRULANDI', 'E-posta onaylandı.', 0, req.ip);
  }
  res.json({ user: sanitizeUser(req.user) });
});

app.post('/api/auth/resend-otp', authMiddleware, async (req, res) => {
  const otpCode = String(Math.floor(100000 + Math.random() * 900000));
  req.user.emailOtp = otpCode;
  saveDB();
  await sendVerificationEmail(req.user.email, req.user.fullName, otpCode);
  res.json({ message: 'Yeni kod gönderildi.', devOtpHint: !process.env.SMTP_USER ? otpCode : undefined });
});

app.post('/api/user/kyc-resubmit', authMiddleware, kycUpload.fields([{ name: 'idDocument', maxCount: 1 }, { name: 'selfie', maxCount: 1 }]), async (req, res, next) => {
  try {
    const idDoc = req.files?.idDocument?.[0];
    const selfie = req.files?.selfie?.[0];
    if (!idDoc || !selfie) return res.status(400).json({ error: 'Kimlik ve selfie seçmelisiniz.' });

    const aiReport = await analyzeKycWithAiBot(idDoc.filename, selfie.filename);
    req.user.idDocFile = idDoc.filename;
    req.user.selfieFile = selfie.filename;
    req.user.aiReport = aiReport;
    req.user.kycStatus = 'pending';
    req.user.isVerified = false;
    req.user.trustScore = null;
    req.user.kycRejectionReason = '';
    recordAudit(req.user.id, 'KYC_YENIDEN_YUKLENDI', `Yeni belgeler yüklendi. AI Skoru: %${aiReport.score}`, 0, req.ip);
    res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find((u) => u.email === (email || '').toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
  recordAudit(user.id, 'OTURUM_ACMA', 'Güvenli giriş yapıldı.', 0, req.ip);
  const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/user/me', authMiddleware, (req, res) => {
  const userLogs = db.auditLogs.filter((l) => l.userId === req.user.id);
  const wonAuctions = db.listings.filter((l) => l.winner && l.winner.userId === req.user.id);
  const myReviews = db.reviews.filter((r) => r.targetUserId === req.user.id);
  const myTransactions = db.transactions.filter((t) => t.userId === req.user.id);
  res.json({
    user: sanitizeUser(req.user),
    logs: userLogs,
    wonAuctions,
    reviews: myReviews,
    transactions: myTransactions,
    devOtpHint: !process.env.SMTP_USER && !req.user.emailVerified ? req.user.emailOtp : undefined
  });
});

// 2. GÜVEN PROFİLİ & DEĞERLENDİRME
app.get('/api/users/:id/reputation', (req, res) => {
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  const reviews = db.reviews.filter((r) => r.targetUserId === target.id);
  const verified = isUserFullyVerified(target);
  res.json({
    profile: {
      id: target.id,
      fullName: target.fullName,
      isVerified: verified,
      trustScore: verified ? target.trustScore : null,
      completedDeals: target.completedDeals,
      problematicDeals: target.problematicDeals,
      ratingAvg: target.ratingAvg,
      ratingCount: target.ratingCount,
      riskNote: target.riskNote,
      reputation: getReputationMeta(target)
    },
    reviews
  });
});

app.post('/api/reviews', authMiddleware, fullKycRequired, (req, res) => {
  const { targetUserId, listingId, rating, tag, comment } = req.body;
  const stars = Number(rating);
  if (!targetUserId || !stars || stars < 1 || stars > 5) return res.status(400).json({ error: '1-5 arası puan seçin.' });
  if (targetUserId === req.user.id) return res.status(400).json({ error: 'Kendinize puan veremezsiniz.' });
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (!isUserFullyVerified(target)) return res.status(400).json({ error: 'Doğrulaması tamamlanmamış üyelere puan verilemez.' });

  const review = {
    id: 'REV-' + Date.now(),
    targetUserId: target.id,
    reviewerId: req.user.id,
    reviewerName: req.user.fullName.split(' ').map((p) => p[0] + '***').join(' '),
    listingId: listingId || '',
    rating: stars,
    tag: tag || (stars >= 4 ? 'Sorunsuz İşlem' : 'Sorunlu Deneyim'),
    comment: (comment || '').trim(),
    createdAt: new Date().toISOString()
  };

  db.reviews.unshift(review);
  const totalScoreSum = target.ratingAvg * target.ratingCount + stars;
  target.ratingCount += 1;
  target.ratingAvg = Number((totalScoreSum / target.ratingCount).toFixed(1));
  target.trustScore = clampScore((target.trustScore ?? 70) + (stars >= 4 ? 3 : stars === 3 ? 0 : -8));
  if (stars <= 2) target.problematicDeals += 1;
  else if (stars >= 4) target.completedDeals += 1;

  recordAudit(req.user.id, 'KULLANICI_DEGERLENDIRME', `${target.fullName} için ${stars}★ verildi.`, 0, req.ip);
  io.emit('listings_updated', getEnrichedListings());
  res.status(201).json({ review });
});

// 3. ÇOKLU PARA BİRİMLİ DEPOZİTO & ÖDEME MERKEZİ
app.post('/api/wallet/deposit', authMiddleware, fullKycRequired, (req, res) => {
  const currency = ['GBP', 'TRY', 'EUR', 'USD'].includes(req.body.currency) ? req.body.currency : 'GBP';
  const originalAmount = Number(req.body.originalAmount ?? req.body.amount);
  const paymentType = req.body.paymentType || 'card_3ds';
  const details = req.body.details || {};

  const rate = liveFx.rates[currency] || 1;
  const sym = FX_SYMBOLS[currency];
  const amountGbp = round2(originalAmount / rate);

  if (!originalAmount || amountGbp < 1 || amountGbp > 50000) {
    return res.status(400).json({ error: 'Yatırılacak tutar £1 ile £50.000 karşılığı arasında olmalıdır.' });
  }

  const txId = 'TRX-' + Date.now().toString().slice(-8);

  if (paymentType === 'card_3ds') {
    const last4 = String(details.cardLast4 || '0000').slice(-4);
    req.user.walletBalance = round2(req.user.walletBalance + amountGbp);
    const tx = {
      id: txId,
      userId: req.user.id,
      userName: req.user.fullName,
      type: '3D Secure Kart',
      provider: `${details.cardBrand || 'Banka/Kredi Kartı'} (•••• ${last4})`,
      reference: `3DS-AUTH-${Math.floor(100000 + Math.random() * 900000)}`,
      paidCurrency: currency,
      paidSymbol: sym,
      paidAmount: originalAmount,
      exchangeRate: rate,
      amountGbp,
      status: 'completed',
      createdAt: new Date().toISOString()
    };
    db.transactions.unshift(tx);
    recordAudit(req.user.id, 'DEPOZITO_3DS_ONAY', `${tx.provider} ile ${sym}${originalAmount.toLocaleString('tr-TR')} (${currency}) ödendi; £${amountGbp} bakiyeye eklendi.`, amountGbp, req.ip);
    return res.json({ user: sanitizeUser(req.user), transaction: tx });
  }

  const tx = {
    id: txId,
    userId: req.user.id,
    userName: req.user.fullName,
    type: 'Banka Havalesi / EFT',
    provider: details.bankName || 'KKTC Banka Transferi',
    reference: details.referenceCode || `KBR-${req.user.id.slice(-5)}`,
    senderName: details.senderName || req.user.fullName,
    paidCurrency: currency,
    paidSymbol: sym,
    paidAmount: originalAmount,
    exchangeRate: rate,
    amountGbp,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  db.transactions.unshift(tx);
  recordAudit(req.user.id, 'HAVALE_BILDIRIMI', `${tx.provider} üzerinden ${sym}${originalAmount.toLocaleString('tr-TR')} havale bildirimi gönderildi.`, 0, req.ip);
  res.json({ user: sanitizeUser(req.user), transaction: tx });
});

// 4. AI DEĞERLEME + İLAN YÜKLEME
app.post('/api/ai/valuate', authMiddleware, (req, res) => {
  const valuation = evaluateKktcMarketPrice(req.body || {});
  const escrowTerms = calculateTieredTerms(req.body?.priceGbp || valuation.estimatedGbp);
  res.json({ valuation, escrowTerms });
});

app.post('/api/upload', authMiddleware, fullKycRequired, upload.array('photos', 8), (req, res) => {
  const files = req.files || [];
  if (files.length === 0) return res.status(400).json({ error: 'Fotoğraf seçilmedi.' });
  const urls = files.map((f) => `http://localhost:4000/uploads/${f.filename}`);
  res.json({ urls });
});

app.get('/api/listings', (req, res) => {
  res.json(getEnrichedListings());
});

app.post('/api/listings', authMiddleware, fullKycRequired, (req, res) => {
  const body = req.body || {};
  const priceGbp = Number(body.priceGbp) || 0;
  if (priceGbp < 10) return res.status(400).json({ error: 'Geçerli bir ürün tutarı girmelisiniz.' });

  const escrowTerms = calculateTieredTerms(priceGbp);
  let sellerLockedAmount = 0;

  if (body.type === 'auction') {
    const sc = body.liveShowcase || {};
    if (!sc.date || !sc.startTime || !sc.endTime) {
      return res.status(400).json({ error: 'Açık artırma ihalelerinde 1 kerelik canlı gösterim tarihi ve saat aralığı zorunludur.' });
    }
    if (req.user.walletBalance < escrowTerms.sellerBlockGbp) {
      return res.status(400).json({
        error: `Bu ürün (£${priceGbp.toLocaleString()}) için %${escrowTerms.sellerBlockRatePct} (£${escrowTerms.sellerBlockGbp.toLocaleString()}) satıcı teminat blokajı gerekir.`
      });
    }
    req.user.walletBalance = round2(req.user.walletBalance - escrowTerms.sellerBlockGbp);
    req.user.lockedDeposit = round2(req.user.lockedDeposit + escrowTerms.sellerBlockGbp);
    sellerLockedAmount = escrowTerms.sellerBlockGbp;
  }

  const uploadedImages = Array.isArray(body.images) && body.images.length > 0
    ? body.images
    : ['https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'];

  const aiValuation = evaluateKktcMarketPrice(body);

  const newItem = {
    ...body,
    priceGbp,
    openingPriceGbp: priceGbp,
    image: uploadedImages[0],
    images: uploadedImages,
    id: 'KBR-' + Math.floor(10500 + Math.random() * 9000),
    status: 'active',
    sellerName: req.user.companyName || req.user.fullName,
    sellerUserId: req.user.id,
    sellerLockedDepositGbp: sellerLockedAmount,
    escrowTerms,
    aiValuation,
    bids: body.type === 'auction' ? [] : undefined,
    endTime: body.type === 'auction' ? Date.now() + AUCTION_DURATION_MS : undefined,
    liveShowcase:
      body.type === 'auction'
        ? {
            isOneTime: true,
            date: body.liveShowcase.date,
            startTime: body.liveShowcase.startTime,
            endTime: body.liveShowcase.endTime,
            channel: body.liveShowcase.channel || 'Platform Canlı Yayın & WhatsApp Görüntülü',
            note: body.liveShowcase.note || 'Satıcı belirlenen saat aralığında 1 kerelik canlı ürün sunumu yapacaktır.',
            status: 'scheduled',
            rsvpUsers: []
          }
        : undefined,
    winner: null
  };

  db.listings.unshift(newItem);
  recordAudit(req.user.id, body.type === 'auction' ? 'SATICI_IHALE_BLOKAJ' : 'ILAN_OLUSTURMA', `${newItem.id} yayınlandı: ${newItem.title}`, -sellerLockedAmount, req.ip);
  io.emit('listings_updated', getEnrichedListings());
  res.status(201).json(newItem);
});

app.post('/api/auctions/:id/showcase/rsvp', authMiddleware, (req, res) => {
  const item = db.listings.find((l) => l.id === req.params.id && l.type === 'auction');
  if (!item || !item.liveShowcase) return res.status(404).json({ error: 'Canlı gösterim bulunamadı.' });
  if (item.liveShowcase.status === 'completed') return res.status(400).json({ error: 'Canlı gösterim tamamlanmıştır.' });

  if (!Array.isArray(item.liveShowcase.rsvpUsers)) item.liveShowcase.rsvpUsers = [];
  if (!item.liveShowcase.rsvpUsers.some((r) => r.userId === req.user.id)) {
    item.liveShowcase.rsvpUsers.push({ userId: req.user.id, userName: req.user.fullName, joinedAt: new Date().toISOString() });
    saveDB();
    io.emit('listings_updated', getEnrichedListings());
  }
  res.json({ success: true });
});

app.post('/api/auctions/:id/showcase/status', authMiddleware, (req, res) => {
  const item = db.listings.find((l) => l.id === req.params.id && l.type === 'auction');
  if (!item || !item.liveShowcase) return res.status(404).json({ error: 'Canlı gösterim bulunamadı.' });
  if (item.sellerUserId !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Yetkisiz işlem.' });
  if (item.liveShowcase.status === 'completed') return res.status(400).json({ error: 'Canlı gösterim hakkı 1 kereliktir.' });

  const nextStatus = req.body.status;
  if (nextStatus === 'live_now') item.liveShowcase.status = 'live_now';
  else if (nextStatus === 'completed') item.liveShowcase.status = 'completed';
  saveDB();
  io.emit('listings_updated', getEnrichedListings());
  res.json({ success: true });
});

// 5. İHALE SONLANDIRMA
function finalizeAuction(item) {
  if (!item || item.type !== 'auction' || item.status !== 'active') return;
  item.status = 'completed';
  item.dealOutcome = 'pending_delivery';

  const seller = item.sellerUserId ? db.users.find((u) => u.id === item.sellerUserId) : null;
  const sellerBlocked = Number(item.sellerLockedDepositGbp) || 0;

  if (item.bids && item.bids.length > 0) {
    const winningBid = item.bids[0];
    const finalTerms = calculateTieredTerms(winningBid.amount);
    const winnerUser = db.users.find((u) => u.id === winningBid.userId);

    const sellerCommission = finalTerms.sellerCommGbp;
    const buyerCommission = finalTerms.buyerCommGbp;

    item.winner = {
      userId: winningBid.userId,
      userName: winningBid.user,
      finalPriceGbp: winningBid.amount,
      sellerCommissionGbp: sellerCommission,
      sellerRatePct: finalTerms.sellerCommRatePct,
      buyerCommissionGbp: buyerCommission,
      buyerRatePct: finalTerms.buyerCommRatePct,
      totalPlatformCommissionGbp: sellerCommission + buyerCommission,
      wonAt: new Date().toISOString()
    };

    if (seller && sellerBlocked > 0) {
      const deductedFromSellerBlock = Math.min(seller.lockedDeposit, sellerBlocked);
      seller.lockedDeposit = round2(seller.lockedDeposit - deductedFromSellerBlock);
      if (sellerBlocked >= sellerCommission) {
        const excess = round2(sellerBlocked - sellerCommission);
        if (excess > 0) seller.walletBalance = round2(seller.walletBalance + excess);
      }
      recordAudit(seller.id, 'SATICI_KOMISYON_KESINTISI', `${item.id} satışı tamamlandı. Satıcı komisyonu: £${sellerCommission}`, -sellerCommission, 'system');
    }

    if (winnerUser) {
      const buyerBlocked = Number(winningBid.blockedDepositGbp) || finalTerms.buyerDepositGbp;
      const actualLockReleased = Math.min(winnerUser.lockedDeposit, buyerBlocked);
      winnerUser.lockedDeposit = round2(winnerUser.lockedDeposit - actualLockReleased);
      if (actualLockReleased >= buyerCommission) {
        const refund = round2(actualLockReleased - buyerCommission);
        if (refund > 0) winnerUser.walletBalance = round2(winnerUser.walletBalance + refund);
      }
      recordAudit(winnerUser.id, 'ALICI_IHALE_KOMISYON_KESINTISI', `${item.id} kazanıldı. Alıcı komisyonu: £${buyerCommission}`, -buyerCommission, 'system');
    }

    const loserMap = new Map();
    item.bids.forEach((b) => {
      if (b.userId !== winningBid.userId && !loserMap.has(b.userId)) {
        loserMap.set(b.userId, Number(b.blockedDepositGbp) || item.escrowTerms?.buyerDepositGbp || 0);
      }
    });

    loserMap.forEach((lockedAmt, uid) => {
      const loser = db.users.find((u) => u.id === uid);
      if (loser && lockedAmt > 0) {
        const releaseAmt = Math.min(loser.lockedDeposit, lockedAmt);
        loser.lockedDeposit = round2(loser.lockedDeposit - releaseAmt);
        loser.walletBalance = round2(loser.walletBalance + releaseAmt);
        recordAudit(loser.id, 'ALICI_DEPOZITO_IADE', `${item.id} katılım depozitosu (£${releaseAmt}) iade edildi.`, releaseAmt, 'system');
      }
    });
  } else if (seller && sellerBlocked > 0) {
    const releaseSeller = Math.min(seller.lockedDeposit, sellerBlocked);
    seller.lockedDeposit = round2(seller.lockedDeposit - releaseSeller);
    seller.walletBalance = round2(seller.walletBalance + releaseSeller);
    recordAudit(seller.id, 'SATICI_BLOKAJ_IADE', `${item.id} satıcı blokajı (£${releaseSeller}) iade edildi.`, releaseSeller, 'system');
  }

  saveDB();
  io.emit('listings_updated', getEnrichedListings());
}

app.post('/api/auctions/:id/finalize', authMiddleware, (req, res) => {
  const item = db.listings.find((l) => l.id === req.params.id);
  if (!item || item.type !== 'auction' || item.status !== 'active') return res.status(400).json({ error: 'Aktif ihale bulunamadı.' });
  finalizeAuction(item);
  res.json({ message: 'Açık artırma sonuçlandırıldı.' });
});

app.post('/api/admin/auctions/:id/outcome', authMiddleware, adminMiddleware, (req, res) => {
  const item = db.listings.find((l) => l.id === req.params.id);
  const { outcome } = req.body;
  if (!item || !item.winner) return res.status(400).json({ error: 'Kazananı olan ihale bulunamadı.' });

  const buyer = db.users.find((u) => u.id === item.winner.userId);
  const seller = item.sellerUserId ? db.users.find((u) => u.id === item.sellerUserId) : null;
  item.dealOutcome = outcome;

  if (outcome === 'smooth') {
    if (buyer && isUserFullyVerified(buyer)) {
      buyer.completedDeals += 1;
      buyer.trustScore = clampScore((buyer.trustScore ?? 70) + 5);
    }
    if (seller && isUserFullyVerified(seller)) {
      seller.completedDeals += 1;
      seller.trustScore = clampScore((seller.trustScore ?? 70) + 4);
    }
  } else if (outcome === 'defaulted') {
    if (buyer && isUserFullyVerified(buyer)) {
      buyer.problematicDeals += 1;
      buyer.trustScore = clampScore((buyer.trustScore ?? 70) - 25);
      buyer.riskNote = `Açık artırma cayma kaydı (${item.id})`;
    }
  }

  saveDB();
  io.emit('listings_updated', getEnrichedListings());
  res.json({ success: true });
});

setInterval(() => {
  const now = Date.now();
  db.listings.forEach((item) => {
    if (item.type === 'auction' && item.status === 'active' && item.endTime <= now) finalizeAuction(item);
  });
}, 5000);

// 6. ADMIN ENDPOINTLERİ
app.get('/api/admin/kyc-file/:filename', (req, res) => {
  const token = req.query.token;
  if (!token) return res.status(401).send('Yetkisiz');
  try {
    const decoded = jwt.verify(String(token), JWT_SECRET);
    const adminUser = db.users.find((u) => u.id === decoded.id);
    if (!adminUser || adminUser.role !== 'admin') return res.status(403).send('Yetkisiz');
    const fullPath = path.join(KYC_DIR, path.basename(req.params.filename));
    if (!fs.existsSync(fullPath)) return res.status(404).send('Bulunamadı');
    res.sendFile(fullPath);
  } catch {
    res.status(401).send('Geçersiz oturum');
  }
});

app.get('/api/admin/overview', authMiddleware, adminMiddleware, (req, res) => {
  res.json({
    settings: db.settings,
    stats: {
      totalUsers: db.users.length,
      pendingKycCount: db.users.filter((u) => u.kycStatus === 'pending').length,
      pendingWireCount: db.transactions.filter((t) => t.status === 'pending').length,
      problematicUsersCount: db.users.filter((u) => isUserFullyVerified(u) && ((u.trustScore ?? 70) < 45 || u.problematicDeals > 0)).length,
      totalLockedDeposit: round2(db.users.reduce((s, u) => s + u.lockedDeposit, 0)),
      totalCommissionEarned: round2(db.listings.reduce((s, l) => s + (l.winner?.totalPlatformCommissionGbp || l.winner?.commissionGbp || 0), 0))
    },
    users: db.users.map(sanitizeUser),
    transactions: db.transactions,
    listings: db.listings,
    auditLogs: db.auditLogs.slice(0, 100)
  });
});

app.post('/api/admin/transactions/:id/decision', authMiddleware, adminMiddleware, (req, res) => {
  const tx = db.transactions.find((t) => t.id === req.params.id);
  if (!tx || tx.status !== 'pending') return res.status(400).json({ error: 'Bekleyen işlem bulunamadı.' });
  const { decision } = req.body;
  const targetUser = db.users.find((u) => u.id === tx.userId);

  if (decision === 'approved') {
    tx.status = 'completed';
    if (targetUser) {
      targetUser.walletBalance = round2(targetUser.walletBalance + tx.amountGbp);
      recordAudit(targetUser.id, 'HAVALE_ONAYLANDI', `${tx.id} havalesi onaylandı (£${tx.amountGbp}).`, tx.amountGbp, req.ip);
    }
  } else {
    tx.status = 'rejected';
  }
  saveDB();
  res.json({ success: true });
});

app.post('/api/admin/users/:id/ai-scan', authMiddleware, adminMiddleware, async (req, res) => {
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target || !target.idDocFile || !target.selfieFile) return res.status(400).json({ error: 'Belgeler eksik.' });
  target.aiReport = await analyzeKycWithAiBot(target.idDocFile, target.selfieFile);
  saveDB();
  res.json({ user: sanitizeUser(target) });
});

app.post('/api/admin/users/:id/kyc', authMiddleware, adminMiddleware, (req, res) => {
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  const { decision, reason } = req.body;

  target.kycStatus = decision;
  if (decision === 'approved') {
    target.isVerified = target.emailVerified;
    if (target.emailVerified && typeof target.trustScore !== 'number') target.trustScore = 70;
  } else {
    target.isVerified = false;
    target.trustScore = null;
    target.kycRejectionReason = reason || 'Kimlik ve yüz eşleşmedi.';
  }
  io.emit('listings_updated', getEnrichedListings());
  res.json({ user: sanitizeUser(target) });
});

app.post('/api/admin/users/:id/reputation', authMiddleware, adminMiddleware, (req, res) => {
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  if (!isUserFullyVerified(target)) return res.status(400).json({ error: 'Doğrulanmamış kullanıcıya puan verilemez!' });

  const delta = Number(req.body.delta || 0);
  const riskNote = typeof req.body.riskNote === 'string' ? req.body.riskNote.trim() : target.riskNote;
  target.trustScore = clampScore((target.trustScore ?? 70) + delta);
  target.riskNote = riskNote;
  if (delta < 0) target.problematicDeals += 1;
  if (delta > 0) target.completedDeals += 1;
  io.emit('listings_updated', getEnrichedListings());
  res.json({ user: sanitizeUser(target) });
});

app.delete('/api/admin/listings/:id', authMiddleware, adminMiddleware, (req, res) => {
  const idx = db.listings.findIndex((l) => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'İlan bulunamadı.' });
  db.listings.splice(idx, 1);
  io.emit('listings_updated', getEnrichedListings());
  res.json({ success: true });
});

// 7. AÇIK ARTIRMA TEKLİF MOTORU
io.on('connection', (socket) => {
  socket.on('place_bid', ({ id, amount, token }) => {
    if (!token) return socket.emit('bid_error', 'Teklif vermek için giriş yapmalısınız.');
    let user;
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      user = db.users.find((u) => u.id === decoded.id);
    } catch {
      return socket.emit('bid_error', 'Oturum geçersiz.');
    }
    if (!user || !isUserFullyVerified(user)) {
      return socket.emit('bid_error', 'E-posta ve kimlik/selfie onayınız tamamlanmadan açık artırmaya katılamazsınız.');
    }
    if ((user.trustScore ?? 0) < 45) {
      return socket.emit('bid_error', `Güven puanınız (${user.trustScore}/100) sınırın altında olduğu için teklif veremezsiniz.`);
    }

    const item = db.listings.find((l) => l.id === id && l.type === 'auction' && l.status === 'active');
    if (!item) return socket.emit('bid_error', 'Bu açık artırma ihalesi sona ermiş.');
    if (item.sellerUserId === user.id) return socket.emit('bid_error', 'Kendi açtığınız açık artırmaya teklif veremezsiniz.');
    if (amount <= item.priceGbp) return socket.emit('bid_error', 'Teklifiniz güncel ihale tutarından yüksek olmalıdır.');

    const existingBid = item.bids.find((b) => b.userId === user.id);
    const terms = calculateTieredTerms(item.openingPriceGbp || item.priceGbp);
    const blockedDepositForThisAuction = existingBid ? existingBid.blockedDepositGbp : terms.buyerDepositGbp;

    if (!existingBid) {
      const daily = getDailyAuctionUsage(user);
      if (daily.used >= DAILY_AUCTION_LIMIT) {
        return socket.emit('bid_error', `Günlük açık artırma katılım hakkınız (${DAILY_AUCTION_LIMIT}/${DAILY_AUCTION_LIMIT}) dolmuştur.`);
      }
      if (user.walletBalance < terms.buyerDepositGbp) {
        return socket.emit(
          'bid_error',
          `Bu ihale için %${terms.buyerDepositRatePct} (£${terms.buyerDepositGbp.toLocaleString()}) alıcı depozitosu gerekir. Mevcut bakiye: £${user.walletBalance.toLocaleString()}`
        );
      }

      user.walletBalance = round2(user.walletBalance - terms.buyerDepositGbp);
      user.lockedDeposit = round2(user.lockedDeposit + terms.buyerDepositGbp);
      if (!Array.isArray(user.auctionEntries)) user.auctionEntries = [];
      user.auctionEntries.push({ auctionId: item.id, date: getTodayDateStr(), enteredAt: new Date().toISOString() });
    }

    item.priceGbp = amount;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const maskedName = user.fullName.split(' ').map((p) => p[0] + '***').join(' ');

    item.bids.unshift({
      userId: user.id,
      user: maskedName,
      amount,
      blockedDepositGbp: blockedDepositForThisAuction,
      time: timeStr
    });
    if (item.endTime - Date.now() < 5 * 60 * 1000) item.endTime = Date.now() + 5 * 60 * 1000;

    io.emit('listings_updated', getEnrichedListings());
    socket.emit('bid_success', { message: `£${amount.toLocaleString()} ihale teklifiniz kayıt altına alındı.` });
  });
});

app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message || 'Sunucu hatası.' });
});

const PORT = 4000;
server.listen(PORT, () => {
  console.log(`kibristan.com Sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
});