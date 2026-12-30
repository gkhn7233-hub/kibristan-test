export interface CategoryGroup {
  id: string;
  label: string;
  iconBg: string;
  iconType: 'car' | 'home' | 'wrench' | 'bag' | 'cog' | 'hammer';
  visibleCount: number;
  items: { name: string; eco?: boolean }[];
}

export const CATEGORY_TREE: CategoryGroup[] = [
  {
    id: 'Vasıta',
    label: 'Vasıta',
    iconBg: '#e53935',
    iconType: 'car',
    visibleCount: 9,
    items: [
      { name: 'Otomobil' },
      { name: 'Arazi, SUV & Pickup' },
      { name: 'Elektrikli Araçlar', eco: true },
      { name: 'Motosiklet' },
      { name: 'Minivan & Panelvan' },
      { name: 'Ticari Araçlar' },
      { name: 'Kiralık Araçlar' },
      { name: 'Deniz Araçları' },
      { name: 'Hasarlı Araçlar' },
      { name: 'Liman Teslim (Gümrüksüz)' },
      { name: 'Klasik Araçlar' }
    ]
  },
  {
    id: 'Emlak',
    label: 'Emlak',
    iconBg: '#f59e0b',
    iconType: 'home',
    visibleCount: 7,
    items: [
      { name: 'Konut' },
      { name: 'İş Yeri' },
      { name: 'Arsa' },
      { name: 'Konut Projeleri' },
      { name: 'Bina' },
      { name: 'Devre Mülk' },
      { name: 'Turistik Tesis' }
    ]
  },
  {
    id: 'Yedek Parça, Aksesuar, Donanım & Tuning',
    label: 'Yedek Parça, Aksesuar, Donanım & Tuning',
    iconBg: '#26a69a',
    iconType: 'wrench',
    visibleCount: 3,
    items: [
      { name: 'Otomotiv Ekipmanları' },
      { name: 'Motosiklet Ekipmanları' },
      { name: 'Deniz Aracı Ekipmanları' }
    ]
  },
  {
    id: 'İkinci El ve Sıfır Alışveriş',
    label: 'İkinci El ve Sıfır Alışveriş',
    iconBg: '#5c6bc0',
    iconType: 'bag',
    visibleCount: 10,
    items: [
      { name: 'Bilgisayar' },
      { name: 'Cep Telefonu & Aksesuar' },
      { name: 'Fotoğraf & Kamera' },
      { name: 'Ev Dekorasyon' },
      { name: 'Ev Elektroniği' },
      { name: 'Elektrikli Ev Aletleri' },
      { name: 'Giyim & Aksesuar' },
      { name: 'Saat' },
      { name: 'Anne & Bebek' },
      { name: 'Kişisel Bakım & Kozmetik' },
      { name: 'Hobi & Oyuncak' },
      { name: 'Oyunculara Özel' },
      { name: 'Kitap, Dergi & Film' },
      { name: 'Müzik' },
      { name: 'Spor' },
      { name: 'Takı & Mücevher' },
      { name: 'Koleksiyon' },
      { name: 'Antika' },
      { name: 'Bahçe & Yapı Market' },
      { name: 'Teknik Elektronik' },
      { name: 'Ofis & Kırtasiye' },
      { name: 'Yiyecek & İçecek' },
      { name: 'Diğer Her Şey' }
    ]
  },
  {
    id: 'İş Makineleri & Sanayi',
    label: 'İş Makineleri & Sanayi',
    iconBg: '#7e57c2',
    iconType: 'cog',
    visibleCount: 4,
    items: [
      { name: 'İş Makineleri' },
      { name: 'Tarım Makineleri' },
      { name: 'Sanayi' },
      { name: 'Elektrik & Enerji' }
    ]
  },
  {
    id: 'Ustalar ve Hizmetler',
    label: 'Ustalar ve Hizmetler',
    iconBg: '#42a5f5',
    iconType: 'hammer',
    visibleCount: 3,
    items: [
      { name: 'Ev Tadilat & Dekorasyon' },
      { name: 'Nakliye' },
      { name: 'Araç Servis & Bakım' },
      { name: 'Oto Ekspertiz' },
      { name: 'Gümrük & Kayıt Takip' }
    ]
  }
];

export function resolveMainCategory(mainCategory: string | undefined, category: string): string {
  if (mainCategory) return mainCategory;
  const found = CATEGORY_TREE.find((g) => g.items.some((sub) => sub.name === category));
  return found ? found.id : 'Vasıta';
}