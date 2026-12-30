import { useEffect, useState, type FormEvent } from 'react';
import { X, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

const API_URL = 'https://kibristan-test.onrender.com';

interface ReputationModalProps {
  targetUserId: string;
  listingId?: string;
  token: string | null;
  currentUserId?: string;
  onClose: () => void;
  onReviewSubmitted: () => void;
}

export function ReputationModal({
  targetUserId,
  listingId,
  token,
  currentUserId,
  onClose,
  onReviewSubmitted
}: ReputationModalProps) {
  const [profile, setProfile] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [rating, setRating] = useState(5);
  const [tag, setTag] = useState('Sorunsuz İşlem & Hızlı Devir');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReputation = async () => {
    const res = await fetch(`${API_URL}/api/users/${targetUserId}/reputation`);
    if (res.ok) {
      const data = await res.json();
      setProfile(data.profile);
      setReviews(data.reviews);
    }
  };

  useEffect(() => {
    loadReputation();
  }, [targetUserId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!token) {
      setError('Değerlendirme yapmak için giriş yapmalısınız.');
      return;
    }
    const res = await fetch(`${API_URL}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ targetUserId, listingId, rating, tag, comment })
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Değerlendirme gönderilemedi.');
      return;
    }
    setSuccess('Değerlendirmeniz kaydedildi ve kullanıcının güven puanı güncellendi.');
    setComment('');
    loadReputation();
    onReviewSubmitted();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 80 }}>
      <div style={{ background: '#fff', maxWidth: 560, width: '100%', borderRadius: 6, overflow: 'hidden', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ background: '#1e293b', color: '#fff', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={17} color="#ffe800" /> Üye Güven Karnesi & İşlem Geçmişi
          </strong>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#fff' }}><X size={20} /></button>
        </div>

        {!profile ? (
          <div style={{ padding: 24, textAlign: 'center', fontSize: 13 }}>Yükleniyor...</div>
        ) : (
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, background: '#f8fafc', padding: 12, borderRadius: 6, border: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>{profile.fullName}</div>
                <span style={{ display: 'inline-block', marginTop: 4, fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 4, background: profile.reputation.bg, color: profile.reputation.color }}>
                  {profile.reputation.label}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 24, fontWeight: 900, color: profile.reputation.color }}>{profile.trustScore} / 100</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>
                  {profile.ratingAvg > 0 ? `★ ${profile.ratingAvg} (${profile.ratingCount} Yorum)` : 'Henüz yıldız puanı yok'}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: 10, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} color="#16a34a" />
                <div>
                  <strong>{profile.completedDeals} Sorunsuz İşlem</strong>
                  <div style={{ color: '#15803d', fontSize: 11 }}>Zamanında ödeme ve devir</div>
                </div>
              </div>
              <div style={{ background: profile.problematicDeals > 0 ? '#fef2f2' : '#f8fafc', border: '1px solid #e2e8f0', padding: 10, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} color={profile.problematicDeals > 0 ? '#dc2626' : '#94a3b8'} />
                <div>
                  <strong style={{ color: profile.problematicDeals > 0 ? '#b91c1c' : '#334155' }}>
                    {profile.problematicDeals} Sorunlu İşlem
                  </strong>
                  <div style={{ color: '#64748b', fontSize: 11 }}>{profile.riskNote || 'Olumsuz kayıt yok'}</div>
                </div>
              </div>
            </div>

            {currentUserId && currentUserId !== targetUserId && (
              <form onSubmit={handleSubmit} style={{ border: '1px solid #cbd5e1', borderRadius: 6, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: 13 }}>Bu Kullanıcıyı Değerlendir</strong>
                {error && <div style={{ color: '#b91c1c', fontSize: 12 }}>{error}</div>}
                {success && <div style={{ color: '#15803d', fontSize: 12 }}>{success}</div>}
                <div style={{ display: 'flex', gap: 6 }}>
                  {[5, 4, 3, 2, 1].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => {
                        setRating(s);
                        setTag(s >= 4 ? 'Sorunsuz İşlem & Hızlı Devir' : s === 3 ? 'Orta Düzey İletişim' : 'Sorunlu İşlem / Yanlış Bilgi');
                      }}
                      style={{
                        flex: 1,
                        padding: '6px',
                        borderRadius: 4,
                        border: rating === s ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: rating === s ? '#eff6ff' : '#fff',
                        fontWeight: 700,
                        fontSize: 12
                      }}
                    >
                      {s} ★
                    </button>
                  ))}
                </div>
                <select value={tag} onChange={(e) => setTag(e.target.value)} style={{ padding: 7, fontSize: 12 }}>
                  <option>Sorunsuz İşlem & Hızlı Devir</option>
                  <option>Ekspertiz Bilgileri Birebir Doğru</option>
                  <option>Zamanında Ödeme Yaptı</option>
                  <option>Sorunlu İşlem / Yanlış Bilgi</option>
                  <option>İhale Sonrası İletişime Geçmedi</option>
                </select>
                <input
                  placeholder="İşlem deneyiminizi kısaca yazın..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  style={{ padding: 8, fontSize: 12 }}
                />
                <button type="submit" style={{ background: '#3f475f', color: '#ffe800', border: 'none', padding: 9, borderRadius: 4, fontWeight: 800, fontSize: 12 }}>
                  Puan ve Yorumu Kaydet
                </button>
              </form>
            )}

            <div>
              <strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>Geçmiş İşlem Değerlendirmeleri ({reviews.length})</strong>
              {reviews.length === 0 ? (
                <div style={{ fontSize: 12, color: '#64748b' }}>Henüz yorum yapılmamış.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                  {reviews.map((r) => (
                    <div key={r.id} style={{ background: '#f8fafc', padding: 8, borderRadius: 4, border: '1px solid #e2e8f0', fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong>{r.reviewerName} • {r.tag}</strong>
                        <span style={{ color: r.rating >= 4 ? '#16a34a' : '#dc2626', fontWeight: 800 }}>{'★'.repeat(r.rating)}</span>
                      </div>
                      {r.comment && <div style={{ color: '#475569', marginTop: 3 }}>{r.comment}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}