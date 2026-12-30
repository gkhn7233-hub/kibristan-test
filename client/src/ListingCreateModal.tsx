import React, { useState } from 'react';
import { Upload, Trash2, ShieldAlert, CheckCircle2, X, Car, Sparkles, Clock } from 'lucide-react';

interface ListingCreateModalProps {
  open?: boolean;
  onClose: () => void;
  form: any;
  setForm: (val: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  userBalance: number;
  uploading: boolean;
  submitting: boolean;
  handlePhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  children?: React.ReactNode;
}

export function ListingCreateModal({
  open = true,
  onClose,
  form,
  setForm,
  onSubmit,
  userBalance,
  uploading,
  submitting,
  handlePhotoUpload,
  children,
}: ListingCreateModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  if (!open) return null;

  const isAuction = form?.type === 'auction';
  const durationHours = Number(form?.durationHours || 48);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Copart Tarzı Üst Başlık */}
        <div className="flex items-center justify-between bg-[#0B1F3A] px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Car className="h-4 w-4" />
              Kıbrıstan Lot & İlan Yükleme Merkezi
            </div>
            <h2 className="mt-0.5 text-lg font-bold">
              {isAuction ? `Açık Artırma Lotu Oluştur (${durationHours} Saat)` : 'Vitrin İlanı Oluştur'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3 Adımlı İlerleme Çubuğu */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          {[
            { n: 1, title: '1. Lot & Araç Bilgileri' },
            { n: 2, title: '2. Fotoğraf & Değerleme' },
            { n: 3, title: '3. Süre, Teminat & Yayın' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n as 1 | 2 | 3)}
              className={`border-b-2 px-4 py-3 text-left transition ${
                step === s.n
                  ? 'border-amber-500 bg-white text-[#0B1F3A]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {/* Adım 1: Mevcut kategori/marka/model alanları */}
            {step === 1 && (
              <div className="space-y-4">
                {children ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">{children}</div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      İlan Başlığı
                      <input
                        type="text"
                        value={form?.title || ''}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="Örn: 2021 Toyota Corolla 1.8 Hibrit"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-slate-700">
                      Başlangıç / Satış Fiyatı (£)
                      <input
                        type="number"
                        value={form?.price || ''}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        placeholder="16200"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Adım 2: Fotoğraflar */}
            {step === 2 && (
              <div className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-amber-500 hover:bg-amber-50/30">
                  <Upload className="h-7 w-7 text-[#0B1F3A]" />
                  <span className="mt-2 text-sm font-semibold text-slate-800">
                    {uploading ? 'Fotoğraflar yükleniyor...' : 'Fotoğraf Seç (En fazla 8)'}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    Net dış cephe, iç mekan, ruhsat/gümrük ve varsa hasar kareleri ekleyin.
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                {Array.isArray(form?.images) && form.images.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {form.images.map((u: string, i: number) => (
                      <div key={i} className="relative h-20 w-28 overflow-hidden rounded-lg border border-slate-200">
                        <img src={u} alt={`Lot görseli ${i + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              images: form.images.filter((_: string, idx: number) => idx !== i),
                            })
                          }
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow"
                          aria-label="Görseli sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Adım 3: Süre, Teminat ve Yayın */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Clock className="h-4 w-4 text-[#0B1F3A]" /> Satış Modu
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      {isAuction ? `Açık Artırma (${durationHours} Saat)` : 'Sabit Fiyat / Vitrin'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Sparkles className="h-4 w-4 text-amber-500" /> Görsel Sayısı
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      {form?.images?.length || 0} / 8 Fotoğraf
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-xs font-semibold text-slate-500">Cüzdan Bakiyesi</div>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      £{Number(userBalance || 0).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    Cüzdan bakiyeniz: <strong>£{Number(userBalance || 0).toLocaleString()}</strong> • Kademeli blokaj
                    ve komisyon kuralları sunucuda otomatik uygulanır.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Alt Aksiyon Çubuğu */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <div className="flex gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((step - 1) as 1 | 2 | 3)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Geri
                </button>
              )}
              {step < 3 && (
                <button
                  type="button"
                  onClick={() => setStep((step + 1) as 1 | 2 | 3)}
                  className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132C52]"
                >
                  Devam Et
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={uploading || submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isAuction ? `${durationHours} Saatlik İhaleyi Başlat` : 'İlanı Yayına Al'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export { ListingCreateModal };

export default ListingCreateModal;
