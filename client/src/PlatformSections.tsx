import { useState } from 'react';
import {
  Plus, Minus, ShieldCheck, Video, Bot, Wallet, Gavel, Award,
  ArrowDown, Store, Clock, X, FileText, CheckCircle2
} from 'lucide-react';

const FAQ_LIST = [
  {
    q: 'kıbrıstan.com nedir, neden burada ilan ve açık artırma açmalıyım?',
    a: 'kıbrıstan.com; KKTC genelinde araç, emlak, iş makineleri ve değerli ürünlerin hem 48 saatlik şeffaf açık artırma ihaleleriyle hem de sabit fiyatlı ilanlarla alınıp satıldığı güvenli bir pazaryeridir. Yapay zeka piyasa değerleme robotu, kimlik/yüz doğrulamalı üyeler ve emanet teminat korumasıyla gerçek alıcı ve satıcıları buluşturur.'
  },
  {
    q: 'Doğrulanmış üyelik ve kimlik/selfie eşleşmesi nasıl çalışır?',
    a: 'Platforma kayıt olan her üye ad soyad, kimlik/pasaport numarası, e-posta doğrulama kodu ve bilgisayardan yüklediği kimlik ön yüzü ile selfie fotoğrafı üzerinden doğrulanır. Eşleşmesi onaylanmayan hesaplara puan verilmez ve ihalelere teklif yetkisi açılmaz.'
  },
  {
    q: '48 saatlik açık artırma ihalesi ve günlük 2 katılım hakkı nedir?',
    a: 'Açık artırma ihaleleri yayına girdiği andan itibaren 48 saat sürer. Her doğrulanmış üye 1 günde en fazla 2 farklı açık artırmaya katılım hakkı kazanır. Giriş yaptığınız ihalede sınırsız artırım yapabilirsiniz; son 5 dakikada teklif gelirse süre otomatik +5 dakika uzar.'
  },
  {
    q: 'Her ihalede 1 kerelik satıcı canlı gösterimi nasıl yapılır?',
    a: 'Satıcı üye ihale oluştururken 48 saatlik süreç içinde ürünü canlı göstereceği gün ve saat aralığını belirler. Tüm katılımcılar bu tarihi görür ve tek seferlik canlı gösterimde motor sesi, ekspertiz veya taşınmaz detaylarını canlı izleyerek güvenle teklif verir.'
  },
  {
    q: 'Kademeli teminat blokajı ve kesinti oranları nasıl uygulanır?',
    a: 'Her ürün için sabit bir rakam yerine ürünün kendi değer kademesine göre oran belirlenir. Satıcı ihale açarken kademe oranında blokaj ayırır (satılırsa kesilir, satılmazsa %100 iade edilir); alıcı ise katılım depozitosu yatırır, kazanırsa içinden komisyon kesilip kalan tutar iade edilir.'
  },
  {
    q: 'TL, Sterlin, Euro ve Dolar ile depozito nasıl yatırılır?',
    a: 'Depozito & Ödeme Merkezi üzerinden Türk Lirası (₺), İngiliz Sterlini (£), Euro (€) veya Amerikan Doları ($) seçerek 3D Secure kartla anında veya KKTC banka havalesi/EFT ile teminat yatırabilirsiniz. Yatırdığınız tutar canlı kur üzerinden Sterlin teminat hesabınıza işlenir.'
  },
  {
    q: 'AI KKTC Piyasa Değerleme Robotu fiyatları nasıl hesaplar?',
    a: 'Ürün yüklenirken yapay zeka robotu KKTC emsal ilanlarını, model yılını, kilometreyi, sağ/sol direksiyon ve gümrük/koçan durumunu analiz ederek en düşük değer, tahmini adil değer ve en yüksek değer bandını otomatik olarak çıkarır.'
  }
];

export const LEGAL_DOCS: Record<string, { title: string; content: string }> = {
  membership: {
    title: 'kıbrıstan.com Üyelik ve Doğrulama Sözleşmesi',
    content:
      '1. Taraflar ve Kapsam: İşbu sözleşme kıbrıstan.com platformuna üye olan gerçek ve tüzel kişiler ile platform yönetimi arasındaki hak ve yükümlülükleri düzenler.\n\n2. Kimlik ve Yüz Eşleşmesi: Platform güvenliği gereği tüm üyeler e-posta doğrulaması ile kimlik ön yüzü ve selfie eşleşmesini tamamlamakla yükümlüdür. Doğrulaması onaylanmayan hesaplara güven puanı tanımlanmaz ve açık artırma ihalelerine katılım yetkisi verilmez.\n\n3. Güven Puanı ve İhale Disiplini: İhaleyi kazanan alıcının veya ürünü satışa sunan satıcının devir yükümlülüğünden haksız cayması halinde bloke edilen teminat irat kaydedilir ve güven puanı düşürülür.'
  },
  kvkk: {
    title: 'Kişisel Verilerin Korunması (KVKK) ve Gizlilik Politikası',
    content:
      '1. Veri Sorumlusu: kıbrıstan.com kullanıcılarının kimlik, iletişim ve işlem güvenliği verilerini yürürlükteki kişisel verilerin korunması mevzuatına uygun olarak işler.\n\n2. Kimlik & Selfie Belgelerinin Saklanması: Yalnızca kimlik ve yüz eşleşmesi doğrulaması amacıyla yüklenen belgeler izole ve şifreli özel kasada tutulur, üçüncü taraflarla paylaşılmaz ve doğrulama tamamlandıktan sonra periyodik olarak imha edilir.\n\n3. Ödeme Güvenliği: Kredi/banka kartı bilgileri hiçbir aşamada sunucularımızda saklanmaz; işlemler 256-bit SSL ve 3D Secure banka altyapısı üzerinden gerçekleşir.'
  },
  escrow: {
    title: 'Açık Artırma İhale ve Emanet (Escrow) Teminat Sözleşmesi',
    content:
      '1. 48 Saatlik İhale Süreci: Açık artırma ilanları 48 saat süreyle yayında kalır. Son 5 dakika içerisinde gelen her teklif ihale süresini 5 dakika uzatır.\n\n2. Çift Taraflı Kademeli Teminat: Ürün değer kademesine göre satıcıdan yükleme blokajı, alıcıdan katılım depozitosu alınır. İhale sonuçlandığında kazanamayan katılımcıların depozitoları kesintisiz iade edilir.\n\n3. 1 Kerelik Canlı Gösterim: Satıcı beyan ettiği gün ve saat aralığında ürünü katılımcılara canlı olarak göstermekle yükümlüdür.'
  },
  cookies: {
    title: 'Çerez (Cookie) Politikası',
    content:
      'kıbrıstan.com; oturum güvenliğinizin korunması, seçtiğiniz para birimi (GBP, TRY, EUR, USD) tercihlerinin hatırlanması ve canlı ihale bildirimlerinin anlık iletilmesi amacıyla zorunlu ve işlevsel tarayıcı depolama teknolojileri kullanır.'
  }
};

interface HeroSectionProps {
  user: any;
  auctions: any[];
  formatPrice: (gbp: number) => string;
  formatRemaining: (endTime?: number) => string;
  onOpenRegister: () => void;
  onOpenLogin: () => void;
  onSelectAuctions: () => void;
  onOpenItem: (item: any) => void;
  onScrollToMarket: () => void;
}

export function PlatformHero({
  user,
  auctions,
  formatPrice,
  formatRemaining,
  onOpenRegister,
  onOpenLogin,
  onSelectAuctions,
  onOpenItem,
  onScrollToMarket
}: HeroSectionProps) {
  const featuredAuction = auctions[0] || null;

  return (
    <section
      style={{
        background: 'linear-gradient(135deg, #27272a 0%, #3f3f46 55%, #1e293b 100%)',
        color: '#fff',
        borderBottom: '1px solid #334155',
        padding: '34px 16px'
      }}
    >
      <div
        style={{
          maxWidth: 1240,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 28,
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', padding: '5px 12px', borderRadius: 20, width: 'fit-content', fontSize: 11, fontWeight: 800, letterSpacing: 0.5 }}>
            <span style={{ color: '#facc15' }}>+</span> KIBRISTAN.COM NEDİR?
          </div>

          <h1 style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.15, letterSpacing: -0.6 }}>
            Çok heye<span style={{ color: '#facc15' }}>canlı</span> ihale & alışveriş
          </h1>

          <p style={{ fontSize: 13.5, color: '#e2e8f0', lineHeight: 1.6, maxWidth: 640 }}>
            kıbrıstan.com’da satıcılar araç, emlak ve ürünlerini <strong>48 saatlik açık artırma ihalelerinde</strong> ve vitrinde satar. Açık artırmada teklif ver, satıcının <strong>1 kerelik canlı gösteriminde</strong> ürünü yerinde izle ya da Hemen Al ilanlarıyla anında sahip ol. Kimlik onaylı üyeler ve emanet teminat güvencesiyle.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {!user ? (
              <>
                <button
                  onClick={onOpenRegister}
                  style={{ background: '#facc15', color: '#0f172a', border: 'none', padding: '11px 22px', borderRadius: 8, fontWeight: 800, fontSize: 13.5 }}
                >
                  Üye ol
                </button>
                <button
                  onClick={onOpenLogin}
                  style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.28)', padding: '11px 22px', borderRadius: 8, fontWeight: 700, fontSize: 13.5 }}
                >
                  Giriş yap
                </button>
              </>
            ) : (
              <button
                onClick={onSelectAuctions}
                style={{ background: '#facc15', color: '#0f172a', border: 'none', padding: '11px 22px', borderRadius: 8, fontWeight: 800, fontSize: 13.5 }}
              >
                48 Saatlik İhalelere Katıl →
              </button>
            )}
            <button
              onClick={onScrollToMarket}
              style={{ background: 'rgba(15,23,42,0.55)', color: '#f8fafc', border: '1px solid #475569', padding: '11px 18px', borderRadius: 8, fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              Vitrine Göz At <ArrowDown size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 4 }}>
            <div onClick={onScrollToMarket} style={{ background: '#f1f5f9', color: '#0f172a', borderRadius: 10, padding: 13, cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Store size={14} /> Kıbrıstan Vitrin
                </div>
                <p style={{ fontSize: 11.5, color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
                  Sabit fiyatlı ve Hemen Al ilanları, günün her saati.
                </p>
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800 }}>Vitrine göz at ↓</span>
            </div>

            <div onClick={onSelectAuctions} style={{ background: '#f1f5f9', color: '#0f172a', borderRadius: 10, padding: 13, cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#dc2626', display: 'inline-block' }} /> 48 Saatlik İhale
                </div>
                <p style={{ fontSize: 11.5, color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
                  Günde 2 ihale hakkıyla gerçek piyasa fiyatında teklif ver.
                </p>
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800 }}>İhaleleri gör →</span>
            </div>

            <div onClick={onSelectAuctions} style={{ background: '#f1f5f9', color: '#0f172a', borderRadius: 10, padding: 13, cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Video size={14} color="#1d4ed8" /> Canlı Gösterim
                </div>
                <p style={{ fontSize: 11.5, color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
                  Her ihalede satıcıdan 1 kerelik canlı ürün sunumu.
                </p>
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800 }}>Gösterimleri incele →</span>
            </div>

            <div onClick={onSelectAuctions} style={{ background: '#f1f5f9', color: '#0f172a', borderRadius: 10, padding: 13, cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Bot size={14} color="#4f46e5" /> AI Değerleme
                </div>
                <p style={{ fontSize: 11.5, color: '#475569', marginTop: 4, lineHeight: 1.4 }}>
                  KKTC emsal fiyat analizi ve kademeli emanet koruması.
                </p>
              </div>
              <span style={{ fontSize: 11.5, fontWeight: 800 }}>Kuralları keşfet →</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 11.5, color: '#cbd5e1', marginTop: 2 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><CheckCircle2 size={14} color="#facc15" /> Kimlik & yüz onaylı üyeler</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><ShieldCheck size={14} color="#facc15" /> Çoklu döviz emanet ödeme</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Award size={14} color="#facc15" /> Güven puanı & şeffaf karne</span>
          </div>
        </div>

        {featuredAuction && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div
              onClick={() => onOpenItem(featuredAuction)}
              style={{
                width: 285,
                background: '#0f172a',
                borderRadius: 28,
                border: '6px solid #18181b',
                boxShadow: '0 22px 45px rgba(0,0,0,0.45)',
                overflow: 'hidden',
                cursor: 'pointer',
                position: 'relative'
              }}
            >
              <div style={{ position: 'relative', height: 390 }}>
                <img src={featuredAuction.image} alt={featuredAuction.title} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.78 }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.15) 45%, rgba(15,23,42,0.95) 100%)' }} />

                <div style={{ position: 'absolute', top: 12, left: 12, right: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ background: 'rgba(15,23,42,0.75)', padding: '4px 9px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                    {featuredAuction.sellerName}
                  </span>
                  <span style={{ background: '#dc2626', padding: '3px 8px', borderRadius: 12, fontSize: 10, fontWeight: 800 }}>
                    ● CANLI İHALE
                  </span>
                </div>

                <div style={{ position: 'absolute', bottom: 12, left: 12, right: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ background: 'rgba(15,23,42,0.75)', padding: '6px 9px', borderRadius: 8, fontSize: 10.5, color: '#e2e8f0' }}>
                    <div><strong>Canlı Gösterim:</strong> {featuredAuction.liveShowcase?.date} ({featuredAuction.liveShowcase?.startTime})</div>
                    {featuredAuction.aiValuation && (
                      <div style={{ color: '#93c5fd', marginTop: 2 }}>
                        AI KKTC Değer: {formatPrice(featuredAuction.aiValuation.minGbp)} – {formatPrice(featuredAuction.aiValuation.maxGbp)}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800, maxWidth: 165, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {featuredAuction.title}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{featuredAuction.district}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 15, fontWeight: 900, color: '#facc15' }}>{formatPrice(featuredAuction.priceGbp)}</div>
                      <div style={{ fontSize: 10, color: '#fca5a5', display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Clock size={10} /> {formatRemaining(featuredAuction.endTime)}
                      </div>
                    </div>
                  </div>

                  <div style={{ background: '#facc15', color: '#0f172a', textAlign: 'center', padding: '9px', borderRadius: 20, fontWeight: 900, fontSize: 12 }}>
                    İhaleyi İncele & Teklif Ver »
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

interface PlatformBottomProps {
  onSelectAuctions: () => void;
  onScrollToMarket: () => void;
  onOpenFinance: () => void;
  onOpenSellerRegister: () => void;
}

export function PlatformBottomSections({ onSelectAuctions, onScrollToMarket, onOpenFinance, onOpenSellerRegister }: PlatformBottomProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [legalModalKey, setLegalModalKey] = useState<string | null>(null);

  return (
    <div style={{ background: '#fff', borderTop: '1px solid #e2e8f0', marginTop: 28 }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '38px 16px', display: 'flex', flexDirection: 'column', gap: 44 }}>
        {/* 1. NEDEN KIBRISTAN.COM? (6 KART) */}
        <section>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginBottom: 18 }}>Neden kıbrıstan.com?</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 16 }}>
            {[
              {
                icon: <Video size={18} color="#b45309" />,
                title: '1 kerelik canlı ürün gösterimiyle güvenle al',
                desc: 'Satıcılar 48 saatlik ihale içinde belirledikleri saat aralığında ürünü canlı yayında gösterir; motor sesinden ekspertize tüm detayları canlı izleyerek teklif verirsin.'
              },
              {
                icon: <ShieldCheck size={18} color="#b45309" />,
                title: 'Kimlik ve yüz eşleşmeli gerçek kişiler',
                desc: 'kıbrıstan.com’a kayıt olan herkes kimlik ön yüzü, selfie ve e-posta koduyla doğrulanır; sahte hesaplar ve fiyat manipülasyonu içeri giremez.'
              },
              {
                icon: <Bot size={18} color="#b45309" />,
                title: 'AI KKTC piyasa değerleme robotu',
                desc: 'Yüklenen her ürün için KKTC emsal ilanları, gümrük ve koçan durumu yapay zeka ile taranır; en düşük ve en yüksek adil değer aralığı şeffaf biçimde sunulur.'
              },
              {
                icon: <Wallet size={18} color="#b45309" />,
                title: 'Çoklu döviz ve kademeli emanet koruması',
                desc: 'TL, Sterlin, Euro ve Dolar ile teminat yatır; ödeme ve teminatlar emanet havuzunda korunsun. İhale kazanılmazsa teminatın kesintisiz cüzdanına iade edilir.'
              },
              {
                icon: <Gavel size={18} color="#b45309" />,
                title: '48 saatlik açık artırma ya da Hemen Al',
                desc: '48 saatlik açık artırma ihalesiyle ürününü gerçek piyasa değerinde sat ya da sabit fiyatlı Hemen Al ilanlarıyla 7/24 alıcı bul.'
              },
              {
                icon: <Award size={18} color="#b45309" />,
                title: 'Şeffaf güven puanı ve işlem karnesi',
                desc: 'Sorunsuz tamamlanan her alım ve satım üyelerin güven puanını yükseltir; 45 puan altındaki sorunlu hesaplar açık artırmalara katılamaz.'
              }
            ].map((card, idx) => (
              <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, background: '#fff' }}>
                <div style={{ width: 38, height: 38, borderRadius: 9, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  {card.icon}
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>{card.title}</h3>
                <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.55 }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 2. SIKÇA SORULAN SORULAR (AKORDEON) */}
        <section id="sss-bolumu">
          <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginBottom: 14 }}>Sıkça sorulan sorular</h2>
          <div style={{ borderTop: '1px solid #e2e8f0' }}>
            {FAQ_LIST.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      padding: '16px 4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      textAlign: 'left',
                      fontSize: 14,
                      fontWeight: 700,
                      color: '#0f172a'
                    }}
                  >
                    <span>{item.q}</span>
                    {isOpen ? <Minus size={17} color="#64748b" /> : <Plus size={17} color="#64748b" />}
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 4px 16px', fontSize: 13, color: '#475569', lineHeight: 1.6 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. KURUMSAL FOOTER */}
        <footer style={{ borderTop: '1px solid #e2e8f0', paddingTop: 28, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 24, alignItems: 'start' }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 21, color: '#0f172a' }}>
              kıbrıstan<span style={{ color: '#eab308' }}>.com</span>
            </div>
            <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 8, lineHeight: 1.55 }}>
              KKTC’nin kimlik doğrulamalı, AI değerleme raporlu ve emanet korumalı yeni nesil açık artırma ve ilan platformu.
            </p>
            <div style={{ marginTop: 12, fontSize: 11, color: '#16a34a', fontWeight: 700 }}>
              ✓ 256-Bit SSL & Kimlik Doğrulamalı Sistem
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <strong style={{ fontSize: 11.5, color: '#64748b', letterSpacing: 0.6 }}>KIBRISTAN</strong>
            <span onClick={onSelectAuctions} style={{ cursor: 'pointer', color: '#334155' }}>Açık artırmalar (48 Saat)</span>
            <span onClick={onScrollToMarket} style={{ cursor: 'pointer', color: '#334155' }}>Hemen Al ilanları</span>
            <span onClick={onSelectAuctions} style={{ cursor: 'pointer', color: '#334155' }}>1 Kerelik Canlı Gösterim</span>
            <span onClick={onOpenFinance} style={{ cursor: 'pointer', color: '#334155' }}>Çoklu Döviz Depozito</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <strong style={{ fontSize: 11.5, color: '#64748b', letterSpacing: 0.6 }}>YARDIM</strong>
            <span onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ cursor: 'pointer', color: '#334155' }}>kıbrıstan.com nedir?</span>
            <span onClick={onSelectAuctions} style={{ cursor: 'pointer', color: '#334155' }}>Açık artırma kuralları</span>
            <span onClick={() => document.getElementById('sss-bolumu')?.scrollIntoView({ behavior: 'smooth' })} style={{ cursor: 'pointer', color: '#334155' }}>Sıkça sorulan sorular</span>
            <span onClick={onOpenSellerRegister} style={{ cursor: 'pointer', color: '#334155' }}>Satıcı & Galeri Kaydı</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <strong style={{ fontSize: 11.5, color: '#64748b', letterSpacing: 0.6 }}>YASAL</strong>
            <span onClick={() => setLegalModalKey('membership')} style={{ cursor: 'pointer', color: '#334155' }}>Üyelik sözleşmesi</span>
            <span onClick={() => setLegalModalKey('kvkk')} style={{ cursor: 'pointer', color: '#334155' }}>KVKK ve gizlilik</span>
            <span onClick={() => setLegalModalKey('escrow')} style={{ cursor: 'pointer', color: '#334155' }}>Açık artırma & emanet sözleşmesi</span>
            <span onClick={() => setLegalModalKey('cookies')} style={{ cursor: 'pointer', color: '#334155' }}>Çerez politikası</span>
          </div>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, background: '#f8fafc' }}>
            <strong style={{ fontSize: 14, color: '#0f172a', display: 'block', marginBottom: 6 }}>Satıcı / Galeri Ol</strong>
            <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.5, marginBottom: 12 }}>
              Mağazanı veya galerini aç, ürünlerini pazaryerinde listele ve 48 saatlik ihalelerle satışlarını büyüt.
            </p>
            <button
              type="button"
              onClick={onOpenSellerRegister}
              style={{ width: '100%', background: '#facc15', color: '#0f172a', border: 'none', padding: '10px', borderRadius: 8, fontWeight: 800, fontSize: 12.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            >
              <Store size={15} /> Satıcı / Galeri Kaydı Aç
            </button>
          </div>
        </footer>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 14, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 11.5, color: '#94a3b8' }}>
          <span>© 2026 kıbrıstan.com — Tüm Hakları Saklıdır.</span>
          <span>Ödemeler ve teminatlar 256-Bit SSL & Emanet koruması altındadır.</span>
        </div>
      </div>

      {/* YASAL SÖZLEŞME OKUMA MODALI */}
      {legalModalKey && LEGAL_DOCS[legalModalKey] && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 95 }}>
          <div style={{ background: '#fff', maxWidth: 620, width: '100%', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ background: '#0f172a', color: '#fff', padding: '13px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileText size={16} color="#facc15" /> {LEGAL_DOCS[legalModalKey].title}
              </strong>
              <button onClick={() => setLegalModalKey(null)} style={{ background: 'transparent', border: 'none', color: '#fff' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: 20, fontSize: 13, color: '#334155', lineHeight: 1.65, whiteSpace: 'pre-line', maxHeight: '70vh', overflowY: 'auto' }}>
              {LEGAL_DOCS[legalModalKey].content}
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', textAlign: 'right' }}>
              <button onClick={() => setLegalModalKey(null)} style={{ background: '#0f172a', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: 6, fontWeight: 700 }}>
                Okudum, Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}