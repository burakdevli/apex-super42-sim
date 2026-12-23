// Simulatorun verebildigi Syntec alarm kodlari ve anlamlari. Kaynak: Syntec CNC Alarm Manual ve Driver Alarm Manual
// (numara ve anlam; aciklama metinleri bu projeye aittir). Yeni bir kod kullanilmadan once buraya eklenir; testler denetler.
export const ALARMS: Record<string, string> = {
  'OP-023': 'İşleme sırasında enerji kesildi', 'OP-072': 'Enerji kesintisinde geri çekilme yapıldı',
  'MOT-009': 'Servo sürücü alarmı', 'MOT-017': 'Birinci artı yazılım sınırı aşıldı', 'MOT-018': 'Birinci eksi yazılım sınırı aşıldı', 'MOT-019': 'Takip hatası sınırı aştı', 'MOT-023': 'Aşırı takip hatası',
  'SPD-009': 'Fener mili sürücü alarmı',
  'COM-003': 'Yazım hatası', 'COM-027': 'Geçersiz karakter',
  'COR-002': 'Dosya yok', 'COR-007': 'Yay yarıçapı çok küçük', 'COR-008': 'Yay bitişi yayın üzerinde değil', 'COR-010': 'Çevrimde Q sıra numarası yok (veya G66 çok derin)', 'COR-011': 'Alt program çağrısı çok derin',
  'COR-017': 'Sıra numarası bulunamadı (M99 P)', 'COR-019': 'Alt programda M99 yok', 'COR-023': 'Adres değeri hatalı', 'COR-024': 'Yay yarıçapı geçersiz', 'COR-030': 'Kesme ilerlemesi sıfır', 'COR-040': 'Blok sonu yazılım strokunu aşıyor',
  'COR-070': 'Geçersiz G kodu', 'COR-100': 'Desteklenmeyen G kodu veya seçenek', 'COR-125': 'T kodu aralık dışında', 'COR-137': 'G04.1 P sırası uyuşmuyor', 'COR-144': 'G04.1 Q değeri hatalı', 'COR-207': 'Belirtilen sıra numarası yok',
  'MAR-002': 'Profil tek yönde ilerlemiyor', 'MAR-004': 'Profilde Z tek yönde ilerlemiyor', 'MAR-005': 'Başlangıç noktası profilin altında', 'MAR-011': 'R seviyesi delik dibinin altında', 'MAR-012': 'Delik dibi verilmedi', 'MAR-018': 'Kaba çevrimde H değeri hatalı', 'MAR-019': 'Diş boyu veya yüksekliği verilmedi', 'MAR-021': 'Diş başlangıç çapı hatalı',
  'AL-100': 'Güç katı (IGBT) aşırı ısındı', 'AL-101': 'Sürücü aşırı yük', 'AL-200': 'Motor aşırı ısındı', 'AL-202': 'Motor aşırı yük', 'AL-203': 'Aşırı tork', 'AL-521': 'Konum sapması aşırı',
  // Ilk nesil tek eksenli suruculerde ayni alarmlarin numarasi
  'AL-10': 'AL-100 karşılığı', 'AL-72': 'AL-101 karşılığı', 'AL-11': 'AL-200 karşılığı', 'AL-16': 'AL-202 karşılığı', 'AL-31': 'AL-203 karşılığı', 'AL-1F': 'AL-521 karşılığı',
};
/** Syntec standart PLC listesine uyan MLC numaralari. Digerleri (100 ve ustu) simulatore ozgudur. */
export const MLC_STD: Record<string, string> = { 'MLC-052': 'Hava basıncı düşük', 'MLC-053': 'Yağlama yağı az', 'MLC-054': 'Kesme sıvısı az', 'MLC-055': 'Pens sıkılı değil' };
