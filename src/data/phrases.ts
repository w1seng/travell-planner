/**
 * Five basic phrases per language: [native, Cyrillic transcription (for the uk UI), Latin transcription (for the en UI)].
 * Order of phrases: hello, thank you, how much is it?, excuse me / sorry, goodbye.
 */
export type Phrase = [native: string, uk: string, en: string];

export const PHRASE_KEYS = ['hello', 'thanks', 'howMuch', 'sorry', 'bye'] as const;

export const PHRASES: Record<string, { name: { uk: string; en: string }; list: Phrase[] }> = {
  pl: {
    name: { uk: 'Польська', en: 'Polish' },
    list: [
      ['Dzień dobry', 'Дзєнь добри', 'jen DOH-bri'],
      ['Dziękuję', 'Дзєнкує', 'jen-KOO-yeh'],
      ['Ile to kosztuje?', 'Іле то коштує?', 'EE-leh toh kosh-TOO-yeh?'],
      ['Przepraszam', 'Пшепрашам', 'psheh-PRAH-shahm'],
      ['Do widzenia', 'До відзеня', 'doh vee-DZEN-yah'],
    ],
  },
  de: {
    name: { uk: 'Німецька', en: 'German' },
    list: [
      ['Hallo / Guten Tag', 'Хало / Ґутен таґ', 'HAH-loh / GOO-ten tahk'],
      ['Danke', 'Данке', 'DAHN-keh'],
      ['Wie viel kostet das?', 'Ві філь костет дас?', 'vee feel KOS-tet das?'],
      ['Entschuldigung', 'Ентшульдіґунґ', 'ent-SHOOL-dee-goong'],
      ['Tschüss', 'Чюс', 'chooss'],
    ],
  },
  fr: {
    name: { uk: 'Французька', en: 'French' },
    list: [
      ['Bonjour', 'Бонжур', 'bon-ZHOOR'],
      ['Merci', 'Мерсі', 'mehr-SEE'],
      ['Combien ça coûte ?', 'Комбʼєн са кут?', 'kom-BYAN sa KOOT?'],
      ['Excusez-moi', 'Екскюзе-муа', 'ex-kew-ZAY mwah'],
      ['Au revoir', 'О ревуар', 'oh ruh-VWAHR'],
    ],
  },
  it: {
    name: { uk: 'Італійська', en: 'Italian' },
    list: [
      ['Ciao / Buongiorno', 'Чао / Буонджорно', 'chow / bwon-JOR-noh'],
      ['Grazie', 'Ґраціє', 'GRAHT-see-eh'],
      ['Quanto costa?', 'Куанто коста?', 'KWAN-toh KOS-tah?'],
      ['Mi scusi', 'Мі скузі', 'mee SKOO-zee'],
      ['Arrivederci', 'Арріведерчі', 'ah-ree-veh-DEHR-chee'],
    ],
  },
  es: {
    name: { uk: 'Іспанська', en: 'Spanish' },
    list: [
      ['Hola', 'Ола', 'OH-lah'],
      ['Gracias', 'Ґрасіас', 'GRAH-see-ahs'],
      ['¿Cuánto cuesta?', 'Куанто куеста?', 'KWAN-toh KWES-tah?'],
      ['Perdón', 'Пердон', 'pehr-DOHN'],
      ['Adiós', 'Адіос', 'ah-DYOHS'],
    ],
  },
  pt: {
    name: { uk: 'Португальська', en: 'Portuguese' },
    list: [
      ['Olá', 'Ола', 'oh-LAH'],
      ['Obrigado / Obrigada', 'Обріґаду / Обріґада', 'oh-bree-GAH-doo'],
      ['Quanto custa?', 'Куанту кушта?', 'KWAN-too KOOSH-tah?'],
      ['Desculpe', 'Дешкульп', 'desh-KOOLP'],
      ['Adeus', 'Адеуш', 'ah-DEH-oosh'],
    ],
  },
  nl: {
    name: { uk: 'Нідерландська', en: 'Dutch' },
    list: [
      ['Hallo', 'Халло', 'HAH-loh'],
      ['Dank je wel', 'Данк є вел', 'dahnk yuh vel'],
      ['Hoeveel kost het?', 'Хувел кост хет?', 'HOO-vayl kost het?'],
      ['Sorry', 'Сорі', 'SOH-ree'],
      ['Doei', 'Дуй', 'dooy'],
    ],
  },
  cs: {
    name: { uk: 'Чеська', en: 'Czech' },
    list: [
      ['Dobrý den', 'Добри ден', 'DOH-bree den'],
      ['Děkuji', 'Дєкую', 'DYEH-koo-yee'],
      ['Kolik to stojí?', 'Колік то стої?', 'KOH-leek toh STOH-yee?'],
      ['Promiňte', 'Проміньте', 'PROH-meen-teh'],
      ['Na shledanou', 'На схледаноу', 'nah SKHLEH-dah-noh'],
    ],
  },
  sk: {
    name: { uk: 'Словацька', en: 'Slovak' },
    list: [
      ['Dobrý deň', 'Добри дєнь', 'DOH-bree dyen'],
      ['Ďakujem', 'Дякуєм', 'DYAH-koo-yem'],
      ['Koľko to stojí?', 'Колько то стої?', 'KOL-koh toh STOH-yee?'],
      ['Prepáčte', 'Препачте', 'PREH-pahch-teh'],
      ['Dovidenia', 'Довідзеня', 'DOH-vee-dyeh-nyah'],
    ],
  },
  hu: {
    name: { uk: 'Угорська', en: 'Hungarian' },
    list: [
      ['Szia / Jó napot', 'Сія / Йов напот', 'SEE-yah / yoh NAH-pot'],
      ['Köszönöm', 'Кьосьоньом', 'KUR-sur-nurm'],
      ['Mennyibe kerül?', 'Меннібе керюль?', 'MEN-nyee-beh KEH-rewl?'],
      ['Elnézést', 'Елнейзейшт', 'EL-nay-zaysht'],
      ['Viszlát', 'Віслат', 'VEES-laht'],
    ],
  },
  ro: {
    name: { uk: 'Румунська', en: 'Romanian' },
    list: [
      ['Bună ziua', 'Буне зіуа', 'BOO-nuh ZEE-wah'],
      ['Mulțumesc', 'Мулцумеск', 'mool-tsoo-MESK'],
      ['Cât costă?', 'Кит косте?', 'kuht KOS-tuh?'],
      ['Scuzați-mă', 'Скузаць-ме', 'skoo-ZAHTS muh'],
      ['La revedere', 'Ла ревєдере', 'lah reh-veh-DEH-reh'],
    ],
  },
  bg: {
    name: { uk: 'Болгарська', en: 'Bulgarian' },
    list: [
      ['Здравейте', 'Здравейте', 'zdra-VEY-teh'],
      ['Благодаря', 'Благодаря', 'bla-go-da-RYA'],
      ['Колко струва?', 'Колко струва?', 'KOL-ko STROO-va?'],
      ['Извинете', 'Ізвінете', 'iz-vi-NEH-teh'],
      ['Довиждане', 'Довіждане', 'do-VEEZH-da-neh'],
    ],
  },
  el: {
    name: { uk: 'Грецька', en: 'Greek' },
    list: [
      ['Γεια σας', 'Я сас', 'YAH sahs'],
      ['Ευχαριστώ', 'Евхарісто', 'ef-hah-ree-STOH'],
      ['Πόσο κάνει;', 'Посо кані?', 'POH-soh KAH-nee?'],
      ['Συγγνώμη', 'Сігномі', 'see-GNOH-mee'],
      ['Αντίο', 'Андіо', 'ahn-DEE-oh'],
    ],
  },
  hr: {
    name: { uk: 'Хорватська', en: 'Croatian' },
    list: [
      ['Bok / Dobar dan', 'Бок / Добар дан', 'bohk / DOH-bar dahn'],
      ['Hvala', 'Хвала', 'HVAH-lah'],
      ['Koliko košta?', 'Коліко кошта?', 'KOH-lee-koh KOSH-tah?'],
      ['Oprostite', 'Опростіте', 'oh-PROH-stee-teh'],
      ['Doviđenja', 'Довідження', 'doh-vee-JEH-nyah'],
    ],
  },
  sl: {
    name: { uk: 'Словенська', en: 'Slovene' },
    list: [
      ['Živijo / Dober dan', 'Живійо / Добер дан', 'zhee-VEE-yoh'],
      ['Hvala', 'Хвала', 'HVAH-lah'],
      ['Koliko stane?', 'Коліко стане?', 'KOH-lee-koh STAH-neh?'],
      ['Oprostite', 'Опростіте', 'oh-PROH-stee-teh'],
      ['Nasvidenje', 'Насвіденьє', 'nahs-VEE-deh-nyeh'],
    ],
  },
  sr: {
    name: { uk: 'Сербська', en: 'Serbian' },
    list: [
      ['Здраво', 'Здраво', 'ZDRAH-voh'],
      ['Хвала', 'Хвала', 'HVAH-lah'],
      ['Колико кошта?', 'Коліко кошта?', 'KOH-lee-koh KOSH-tah?'],
      ['Извините', 'Ізвініте', 'iz-VEE-nee-teh'],
      ['Довиђења', 'Довіджєня', 'doh-vee-JEH-nyah'],
    ],
  },
  en: {
    name: { uk: 'Англійська', en: 'English' },
    list: [
      ['Hello', 'Хелоу', 'heh-LOH'],
      ['Thank you', 'Сенк ю', 'THANK yoo'],
      ['How much is it?', 'Хау мач із іт?', 'how MUCH iz it?'],
      ['Excuse me', 'Ікск’юз мі', 'ik-SKYOOZ mee'],
      ['Goodbye', 'Ґудбай', 'good-BYE'],
    ],
  },
  da: {
    name: { uk: 'Данська', en: 'Danish' },
    list: [
      ['Hej', 'Хай', 'hi'],
      ['Tak', 'Так', 'tahk'],
      ['Hvad koster det?', 'Ва костер де?', 'va KOS-ter deh?'],
      ['Undskyld', 'Унскуль', 'OON-skool'],
      ['Farvel', 'Фавель', 'fah-VEL'],
    ],
  },
  sv: {
    name: { uk: 'Шведська', en: 'Swedish' },
    list: [
      ['Hej', 'Хей', 'hey'],
      ['Tack', 'Так', 'tahk'],
      ['Vad kostar det?', 'Ва костар де?', 'vah KOS-tar deh?'],
      ['Ursäkta', 'Ушекта', 'OO-shek-tah'],
      ['Hej då', 'Хей до', 'hey DOH'],
    ],
  },
  no: {
    name: { uk: 'Норвезька', en: 'Norwegian' },
    list: [
      ['Hei', 'Хей', 'hi'],
      ['Takk', 'Такк', 'tahk'],
      ['Hva koster det?', 'Ва костер де?', 'vah KOS-ter deh?'],
      ['Unnskyld', 'Уншюль', 'OON-shil'],
      ['Ha det', 'Ха де', 'HAH deh'],
    ],
  },
  fi: {
    name: { uk: 'Фінська', en: 'Finnish' },
    list: [
      ['Hei / Moi', 'Хей / Мой', 'hey / moy'],
      ['Kiitos', 'Кійтос', 'KEE-tohs'],
      ['Paljonko se maksaa?', 'Пальйонко се максаа?', 'PAHL-yon-koh seh MAHK-sah?'],
      ['Anteeksi', 'Антеексі', 'AHN-teek-see'],
      ['Näkemiin', 'Някеміін', 'NA-keh-meen'],
    ],
  },
  et: {
    name: { uk: 'Естонська', en: 'Estonian' },
    list: [
      ['Tere', 'Тере', 'TEH-reh'],
      ['Aitäh', 'Айтях', 'EYE-tah'],
      ['Kui palju see maksab?', 'Куй пальйу сее максаб?', 'kwee PAHL-yoo seh MAHK-sahb?'],
      ['Vabandage', 'Вабандаґе', 'VAH-bahn-dah-geh'],
      ['Head aega', 'Хеад аеґа', 'heh-ahd AH-eh-gah'],
    ],
  },
  lv: {
    name: { uk: 'Латиська', en: 'Latvian' },
    list: [
      ['Sveiki', 'Свейкі', 'SVAY-kee'],
      ['Paldies', 'Палдієс', 'PAHL-dee-es'],
      ['Cik tas maksā?', 'Цик тас макса?', 'tsik tahs MAHK-sah?'],
      ['Atvainojiet', 'Атвайнойієт', 'AHT-vai-noy-et'],
      ['Uz redzēšanos', 'Уз редзешанос', 'ooz RED-zeh-shah-nos'],
    ],
  },
  lt: {
    name: { uk: 'Литовська', en: 'Lithuanian' },
    list: [
      ['Labas', 'Лабас', 'LAH-bahs'],
      ['Ačiū', 'Ачю', 'AH-choo'],
      ['Kiek kainuoja?', 'Кєк кайнуоя?', 'kyek kai-NWOH-yah?'],
      ['Atsiprašau', 'Аціпрашау', 'aht-see-prah-SHOW'],
      ['Viso gero', 'Вісо ґеро', 'VEE-soh GEH-roh'],
    ],
  },
  tr: {
    name: { uk: 'Турецька', en: 'Turkish' },
    list: [
      ['Merhaba', 'Мерхаба', 'MEHR-hah-bah'],
      ['Teşekkür ederim', 'Тешеккюр едерім', 'teh-shek-KEWR eh-deh-reem'],
      ['Ne kadar?', 'Не кадар?', 'neh kah-DAHR?'],
      ['Affedersiniz', 'Аффедерсініз', 'ahf-feh-DEHR-see-neez'],
      ['Hoşça kalın', 'Хошча калин', 'HOSH-chah kah-luhn'],
    ],
  },
  ka: {
    name: { uk: 'Грузинська', en: 'Georgian' },
    list: [
      ['გამარჯობა', 'Ґамарджоба', 'gah-mar-JOH-bah'],
      ['მადლობა', 'Мадлоба', 'mahd-LOH-bah'],
      ['რა ღირს?', 'Ра ґірс?', 'rah GHIRS?'],
      ['ბოდიში', 'Бодіші', 'boh-DEE-shee'],
      ['ნახვამდის', 'Нахвамдіс', 'nakh-VAHM-dees'],
    ],
  },
  hy: {
    name: { uk: 'Вірменська', en: 'Armenian' },
    list: [
      ['Բարև', 'Барев', 'bah-REV'],
      ['Շնորհակալություն', 'Шнорхакалутюн', 'shnor-hah-kah-loo-TYOON'],
      ['Ի՞նչ արժե', 'Інч арже?', 'eench ar-ZHEH?'],
      ['Ներեցեք', 'Нерецек', 'neh-reh-TSEK'],
      ['Ցտեսություն', 'Цтесутюн', 'tsuh-teh-soo-TYOON'],
    ],
  },
  ja: {
    name: { uk: 'Японська', en: 'Japanese' },
    list: [
      ['こんにちは', 'Конніті ва', 'kon-nee-chee-wah'],
      ['ありがとう', 'Арігато', 'ah-ree-gah-toh'],
      ['いくらですか？', 'Ікура дес ка?', 'ee-koo-rah dess kah?'],
      ['すみません', 'Сумімасен', 'soo-mee-mah-sen'],
      ['さようなら', 'Сайонара', 'sah-yoh-nah-rah'],
    ],
  },
  ar: {
    name: { uk: 'Арабська', en: 'Arabic' },
    list: [
      ['مرحبا', 'Мархаба', 'MAR-ha-ba'],
      ['شكرا', 'Шукран', 'SHOOK-ran'],
      ['بكم هذا؟', 'Бікам хаза?', 'bi-KAM ha-za?'],
      ['عفوا', 'Афван', 'AF-wan'],
      ['مع السلامة', 'Маа ас-салама', 'MA-a as-sa-LA-ma'],
    ],
  },
  he: {
    name: { uk: 'Іврит', en: 'Hebrew' },
    list: [
      ['שלום', 'Шалом', 'shah-LOHM'],
      ['תודה', 'Тода', 'toh-DAH'],
      ['כמה זה עולה?', 'Кама зе оле?', 'KAH-mah zeh oh-LEH?'],
      ['סליחה', 'Сліха', 'slee-KHAH'],
      ['להתראות', 'Ле-итраот', 'leh-heet-rah-OHT'],
    ],
  },
  uk: {
    name: { uk: 'Українська', en: 'Ukrainian' },
    list: [
      ['Привіт / Добрий день', 'Привіт', 'pry-VEET / DOH-bryi den'],
      ['Дякую', 'Дякую', 'DYAH-koo-yoo'],
      ['Скільки коштує?', 'Скільки коштує?', 'SKEEL-ky KOSH-too-ye?'],
      ['Вибачте', 'Вибачте', 'VY-bach-te'],
      ['До побачення', 'До побачення', 'doh po-BAH-chen-nya'],
    ],
  },
};
