import React, { useMemo, useState } from 'react';
import { Calendar, List, Radio, Search, Layers, Clock, ChevronRight, Sparkles } from 'lucide-react';

export interface AuctionSaleRow {
  id: string;
  saleTime: string;
  saleName: string;
  branch: 'Lefkoşa' | 'Girne' | 'Gazimağusa' | 'İskele' | 'Güzelyurt';
  saleType: 'KKTC Merkez' | 'Gümrüklü Filo' | 'Kiralık/Kurumsal' | 'Hasarlı/Onarım';
  lane: 'A' | 'B' | 'C' | 'D' | 'E';
  items: number;
  status: 'LIVE' | 'UPCOMING' | 'FUTURE';
  highlight?: string;
}

interface TodaysAuctionViewProps {
  listings?: any[];
  formatPrice?: (gbp: number) => string;
  onJoinLive?: (sale: AuctionSaleRow) => void;
  onViewSaleList?: (sale: AuctionSaleRow) => void;
}

const DEFAULT_SALES: AuctionSaleRow[] = [
  {
    id: 'sale-lef-a',
    saleTime: '17:00 TRT',
    saleName: 'Lefkoşa Merkez — Sağ Direksiyon Filo',
    branch: 'Lefkoşa',
    saleType: 'KKTC Merkez',
    lane: 'A',
    items: 42,
    status: 'LIVE',
    highlight: 'Çalışır & Yürür (Run & Drive) + Ekspertiz Raporlu',
  },
  {
    id: 'sale-gir-b',
    saleTime: '18:30 TRT',
    saleName: 'Girne Liman — Gümrüklü İthal Lotlar',
    branch: 'Girne',
    saleType: 'Gümrüklü Filo',
    lane: 'B',
    items: 28,
    status: 'UPCOMING',
    highlight: 'Gümrük Beyannamesi Hazır',
  },
  {
    id: 'sale-gaz-c',
    saleTime: '20:00 TRT',
    saleName: 'Gazimağusa — Kurumsal Kiralık Çıkışı',
    branch: 'Gazimağusa',
    saleType: 'Kiralık/Kurumsal',
    lane: 'C',
    items: 35,
    status: 'UPCOMING',
  },
  {
    id: 'sale-isk-d',
    saleTime: '21:30 TRT',
    saleName: 'İskele — Hasarlı & Onarım Koridoru',
    branch: 'İskele',
    saleType: 'Hasarlı/Onarım',
    lane: 'D',
    items: 19,
    status: 'FUTURE',
  },
  {
    id: 'sale-guz-e',
    saleTime: '22:30 TRT',
    saleName: 'Güzelyurt — Ticari, Pikap & Ağır Vasıta',
    branch: 'Güzelyurt',
    saleType: 'KKTC Merkez',
    lane: 'E',
    items: 14,
    status: 'FUTURE',
  },
];

const LANE_GUIDE = [
  { lane: 'A', range: '1 – 500', desc: 'Çalışır & Yürür (Run & Drive) Otomobiller' },
  { lane: 'B', range: '501 – 1000', desc: 'Gümrüklü / İthal Filo Araçları' },
  { lane: 'C', range: '1001 – 1500', desc: 'Kiralık & Kurumsal Bakımlı Araçlar' },
  { lane: 'D', range: '1501 – 2000', desc: 'Hasarlı / Onarım Lotları' },
  { lane: 'E', range: '2001+', desc: 'Motosiklet, Ticari, Tekne & İş Makinesi' },
];

export default function TodaysAuctionView({
  listings = [],
  onJoinLive,
  onViewSaleList,
}: TodaysAuctionViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [saleType, setSaleType] = useState<string>('ALL');
  const [query, setQuery] = useState<string>('');
  const [showLaneGuide, setShowLaneGuide] = useState<boolean>(false);

  const sales = useMemo(() => {
    if (!Array.isArray(listings) || listings.length === 0) return DEFAULT_SALES;
    // Mevcut ilanlardan şube bazlı dinamik adet güncellemesi
    return DEFAULT_SALES.map((row) => {
      const matched = listings.filter(
        (l) => String(l?.city || l?.location || '').toLowerCase().includes(row.branch.toLowerCase())
      ).length;
      return matched > 0 ? { ...row, items: row.items + matched } : row;
    });
  }, [listings]);

  const liveSales = useMemo(() => sales.filter((s) => s.status === 'LIVE'), [sales]);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const typeOk = saleType === 'ALL' || s.saleType === saleType;
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        s.saleName.toLowerCase().includes(q) ||
        s.branch.toLowerCase().includes(q) ||
        s.lane.toLowerCase().includes(q);
      return typeOk && qOk;
    });
  }, [sales, saleType, query]);

  return (
    <section className="space-y-6">
      {/* Üst Başlık & Calendar / List Geçişi */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600">
            <Radio className="h-4 w-4 text-emerald-600" />
            Copart Today&apos;s Auctions Mimarisi
          </div>
          <h1 className="mt-0.5 text-xl font-extrabold text-[#0B1F3A]">Bugünün İhaleleri (KKTC)</h1>
          <p className="text-xs text-slate-500">
            Canlı şube koridorlarını takip edin, ön teklif için satış listesini açın veya takvim görünümüne geçin.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'calendar'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Takvim
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'list'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Liste
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLaneGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Layers className="h-3.5 w-3.5 text-[#0B1F3A]" />
            Koridor Nedir?
          </button>
        </div>
      </div>

      {/* Koridor (Lane) Rehberi */}
      {showLaneGuide && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-900">
            Koridor (Lane) & Lot Numarası Eşleşmesi
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            {LANE_GUIDE.map((g) => (
              <div key={g.lane} className="rounded-lg border border-amber-200/80 bg-white p-3">
                <div className="text-xs font-extrabold text-[#0B1F3A]">Koridor {g.lane}</div>
                <div className="text-[11px] font-semibold text-amber-700">{g.range}</div>
                <div className="mt-1 text-[11px] text-slate-600">{g.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Auctions Live Right Now & Sale Highlights */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B1F3A]">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              Şu An Canlı İhaleler
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              {liveSales.length} Aktif Salon
            </span>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {liveSales.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">{s.saleName}</div>
                  <div className="text-xs text-slate-500">
                    Koridor <strong className="text-slate-800">{s.lane}</strong> • {s.items} Araç • {s.saleTime}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewSaleList?.(s)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Listeyi Gör
                  </button>
                  <button
                    type="button"
                    onClick={() => onJoinLive?.(s)}
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    İhaleye Katıl
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#0B1F3A] p-4 text-white shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-4 w-4" />
            Satış Öne Çıkanları
          </div>
          <ul className="mt-3 space-y-2.5 text-xs text-slate-200">
            {sales
              .filter((s) => s.highlight)
              .map((s) => (
                <li key={s.id} className="rounded-lg bg-white/5 p-2.5">
                  <div className="font-bold text-white">{s.branch}</div>
                  <div className="mt-0.5 text-slate-300">{s.highlight}</div>
                </li>
              ))}
          </ul>
        </div>
      </div>

      {/* Filtre Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">
            Satış Tipi:
            <select
              value={saleType}
              onChange={(e) => setSaleType(e.target.value)}
              className="ml-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <option value="ALL">TÜMÜ</option>
              <option value="KKTC Merkez">KKTC Merkez</option>
              <option value="Gümrüklü Filo">Gümrüklü Filo</option>
              <option value="Kiralık/Kurumsal">Kiralık/Kurumsal</option>
              <option value="Hasarlı/Onarım">Hasarlı/Onarım</option>
            </select>
          </label>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Şube, satış adı veya koridor ara..."
            className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
          />
        </div>
      </div>

      {/* Liste veya Takvim Görünümü */}
      {viewMode === 'list' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-extrabold text-[#0B1F3A]">
            Bugünkü İhale Programı ({filteredSales.length} Satış)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Saat</th>
                  <th className="px-4 py-3">Satış Adı</th>
                  <th className="px-4 py-3">Satış Tipi</th>
                  <th className="px-4 py-3">Koridor</th>
                  <th className="px-4 py-3">Araç</th>
                  <th className="px-4 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#0B1F3A]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {s.saleTime}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{s.saleName}</div>
                      {s.status === 'LIVE' && (
                        <span className="mt-0.5 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          CANLI
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.saleType}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{s.lane}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{s.items}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewSaleList?.(s)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#132C52]"
                      >
                        Listeyi Gör
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {(['Lefkoşa', 'Girne', 'Gazimağusa', 'İskele', 'Güzelyurt'] as const).map((branch) => {
            const branchSales = filteredSales.filter((s) => s.branch === branch);
            return (
              <div key={branch} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <div className="border-b border-slate-100 pb-2 text-xs font-extrabold text-[#0B1F3A]">
                  {branch}
                </div>
                <div className="mt-3 space-y-2.5">
                  {branchSales.length === 0 ? (
                    <div className="text-[11px] text-slate-400">Filtreye uygun seans yok</div>
                  ) : (
                    branchSales.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onViewSaleList?.(s)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:border-amber-400 hover:bg-amber-50/40"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#0B1F3A]">
                          <span>{s.saleTime}</span>
                          <span>Koridor {s.lane}</span>
                        </div>
                        <div className="mt-1 line-clamp-2 text-xs font-semibold text-slate-800">
                          {s.saleName}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">{s.items} Araç</div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
