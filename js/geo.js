// المحافظات العراقية ووحداتها الإدارية (الأقضية)
// المصدر: وحدات تعداد 2024 الصادرة عن الجهاز المركزي للإحصاء وتكنولوجيا المعلومات،
// كما نشرها موقع citypopulation.de: https://www.citypopulation.de/en/iraq/admin/
// تاريخ التحقق: 2026-12-14
// وُحِّد الإملاء العربي (الياء والهاء والهمزات) ولم تُضف أي وحدة من خارج المصدر.
// المعرّفات ثابتة ومستقلة عن الأسماء العربية؛ لا تغيّرها لأن الاشتراكات والإعدادات تُحفظ بها.
// بعض الأقضية المتنازع عليها إدارياً ترد تحت محافظتين كما في المصدر.

export const GEO_SOURCE = {
  title: 'الوحدات الإدارية لتعداد العراق 2024 — الجهاز المركزي للإحصاء (عبر citypopulation.de)',
  url: 'https://www.citypopulation.de/en/iraq/admin/',
  checked: '2026-12-14'
};

const RAW = [
  ['anbar', 'الأنبار', 'amiriyah:العامرية|fallujah:الفلوجة|habbaniyah:الحبانية|karmah:الكرمة|qaim:القائم|ubur:العبور|anah:عانة|ramadi:الرمادي|rutbah:الرطبة|haditha:حديثة|hit:هيت|rawah:راوة'],
  ['basra', 'البصرة', 'abualkhasib:أبو الخصيب|dair:الدير|basra:البصرة|faw:الفاو|haritha:الهارثة|midaina:المدينة|qurna:القرنة|sadiq:الصادق|zubair:الزبير|safwan:سفوان|shattalarab:شط العرب'],
  ['muthanna', 'المثنى', 'hilal:الهلال|khidr:الخضر|majd:المجد|warka:الوركاء|najmi:النجمي|rumaitha:الرميثة|salman:السلمان|samawa:السماوة|suwair:السوير'],
  ['qadisiyah', 'القادسية', 'diwaniyah:الديوانية|afak:عفك|akad:أكد (الدغارة)|budair:البدير|hamza:الحمزة|mahnawiyah:المهناوية|shafiiyah:الشافعية|shamiyah:الشامية|shinaqiyah:الشناقية|saniyah:السنية|sudair:السدير|ghammas:غماس|sumer:سومر'],
  ['najaf', 'النجف', 'kufa:الكوفة|manathera:المناذرة|mishkhab:المشخاب|najaf:النجف'],
  ['erbil', 'أربيل', 'ainkawa:عنكاوة|erbil:أربيل|dashtihawler:دشتي هولير|harir:حرير|choman:جومان|khabat:خبات|khalifan:خليفان|koya:كويسنجق|mergasur:ميركسور|pirmam:بيرمام|qushtapa:قوشتبة|rawanduz:راوندوز|shaqlawa:شقلاوة|sidakan:سيدكان|soran:سوران'],
  ['sulaymaniyah', 'السليمانية', 'sulaymaniyah:السليمانية|penjwin:بنجوين|pshdar:بشدر|bazyan:بازيان|darbandikhan:دربندخان|dukan:دوكان|hajiawa:حاجياوة|chamchamal:جمجمال|kalar:كلار|khanaqin:خانقين|kifri:كفري|mawat:ماوت|qaradagh:قرة داغ|ranya:رانية|saidsadiq:سيد صادق|sharazur:شارة زور|sharbazher:شاربازير'],
  ['babil', 'بابل', 'hashimiyah:الهاشمية|hilla:الحلة|kifl:الكفل|mahawil:المحاويل|musayyib:المسيب|qasim:القاسم|kutha:كوثى'],
  ['baghdad', 'بغداد', 'abughraib:أبو غريب|adhamiyah:الأعظمية|karkh:الكرخ|kadhimiya:الكاظمية|madain:المدائن|mahmudiyah:المحمودية|rashidiyah:الراشدية|rusafa:الرصافة|sadr1:الصدر الأولى|sadr2:الصدر الثانية|tarmiyah:الطارمية|zuhur:الزهور|zawra:الزوراء|fadakadhimiya:فضاء الكاظمية (التاجي)|samakadhimiya:سما الكاظمية (ذات السلاسل)'],
  ['duhok', 'دهوك', 'akre:عقرة|amadiya:العمادية|shekhan:الشيخان|bardarash:بردرش|batifa:باتيفا|duhok:دهوك|sumel:سميل|zakho:زاخو'],
  ['dhiqar', 'ذي قار', 'dawaya:الدواية|batha:البطحاء|fajr:الفجر|fuhud:الفهود|gharraf:الغراف|islah:الإصلاح|chibayish:الجبايش|nasiriyah:الناصرية|nasr:النصر|rifai:الرفاعي|shatra:الشطرة|karmatbanisaid:كرمة بني سعيد|qalatsukkar:قلعة سكر|saiddakhil:سيد دخيل|suqalshuyukh:سوق الشيوخ'],
  ['diyala', 'ديالى', 'khalis:الخالص|mansuriyah:المنصورية|muqdadiyah:المقدادية|baladruz:بلدروز|baqubah:بعقوبة|khanaqin:خانقين|kifri:كفري|mandali:مندلي'],
  ['halabja', 'حلبجة', 'bamo:بمو|biara:بيارة|halabja:حلبجة|khurmal:خورمال|sirwan:سيروان'],
  ['karbala', 'كربلاء', 'hindiyah:الهندية|hur:الحر|husainiyah:الحسينية|jadwalgharbi:الجدول الغربي|tamur:عين التمر|karbala:كربلاء'],
  ['kirkuk', 'كركوك', 'dibis:الدبس|hawija:الحويجة|daquq:داقوق|kirkuk:كركوك'],
  ['maysan', 'ميسان', 'amarah:العمارة|aligharbi:علي الغربي|kahla:الكحلاء|maimuna:الميمونة|majar:المجر الكبير|kumait:كميت|qalatsalih:قلعة صالح'],
  ['nineveh', 'نينوى', 'baaj:البعاج|hatra:الحضر|hamdaniya:الحمدانية|mosul:الموصل|shekhan:الشيخان|makhmur:مخمور|sinjar:سنجار|talafar:تلعفر|telkaif:تلكيف'],
  ['salahaddin', 'صلاح الدين', 'dour:الدور|dujail:الدجيل|dhuluiyah:الضلوعية|alam:العلم|amirli:آمرلي|shirqat:الشرقاط|baiji:بيجي|balad:بلد|samarra:سامراء|tikrit:تكريت|tuz:طوز خورماتو'],
  ['wasit', 'واسط', 'ahrar:الأحرار|aziziyah:العزيزية|hai:الحي|kut:الكوت|muwaffaqiyah:الموفقية|numaniyah:النعمانية|suwaira:الصويرة|zubaidiya:الزبيدية|badra:بدرة']
];

const coll = new Intl.Collator('ar');
export const GOVS = RAW.map(([id, name, d]) => ({
  id, name,
  districts: d.split('|').map(s => { const [k, n] = s.split(':'); return {id: `${id}.${k}`, name: n}; }).sort((a, b) => coll.compare(a.name, b.name))
})).sort((a, b) => coll.compare(a.name, b.name));

export const gov = id => GOVS.find(g => g.id === id) || null;
export function district(id) {
  if (!id) return null;
  const g = gov(id.split('.')[0]);
  return g ? g.districts.find(d => d.id === id) || null : null;
}
// اسم الموقع للعرض؛ القضاء غير المدرج يُحفظ نصاً يكتبه المستخدم
export function placeLabel(p) {
  if (!p || !p.gov) return '';
  const g = gov(p.gov);
  const d = p.district === 'custom' ? p.customDistrict : (district(p.district) || {}).name;
  return [g && g.name, d].filter(Boolean).join(' — ');
}
