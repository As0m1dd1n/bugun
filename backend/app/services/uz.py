"""Узбекские переводы серверных строк и демо-данных. Черновик: стоит вычитать носителю."""

UZ: dict[str, str] = {
    # ошибки
    "Не удалось проверить вход через Telegram. Откройте приложение заново.": "Telegram orqali kirishni tekshirib bo‘lmadi. Ilovani qaytadan oching.",
    "Откройте приложение из Telegram.": "Ilovani Telegram ichida oching.",
    "Такого места нет": "Bunday joy yo‘q",
    "Не хватает поинтов": "Ball yetarli emas",
    "Напишите хотя бы {n} символов": "Kamida {n} ta belgi yozing",
    "Отзыв слишком длинный": "Sharh juda uzun",
    "Слишком много файлов: не больше 5 фото и 2 видео": "Fayllar juda ko‘p: ko‘pi bilan 5 ta surat va 2 ta video",
    "Файл «{name}» больше {mb} МБ": "«{name}» fayli {mb} MB dan katta",
    "Проверьте суммы в форме «Сколько потратили»": "«Qancha sarfladingiz» shaklidagi summalarni tekshiring",
    "Не удалось прочитать видео «{name}»": "«{name}» videosini o‘qib bo‘lmadi",
    "Видео длиннее {n} секунд — снимите покороче": "Video {n} soniyadan uzun — qisqaroq oling",
    "Не получилось открыть фото «{name}». Подойдут JPG, PNG, WebP.": "«{name}» suratini ochib bo‘lmadi. JPG, PNG, WebP mos keladi.",
    "Не больше {photos} фото и {videos} видео": "Ko‘pi bilan {photos} ta surat va {videos} ta video",
    # поинты
    "Фото × {n}": "Surat × {n}",
    "Текст": "Matn",
    "Видео × {n}": "Video × {n}",
    "Бонус за полный отзыв": "To‘liq sharh uchun bonus",
    "Регистрация": "Ro‘yxatdan o‘tish",
    "За отзыв": "Sharh uchun",
    "Покупка": "Xarid",
    "Такого пакета нет": "Bunday paket yo‘q",
    "Открыты свежие фото": "Yangi suratlar ochildi",
    "Купон на скидку 10%": "10% chegirma kuponi",
    "Dev: тестовые поинты": "Dev: sinov ballari",
    # исправления заведения
    "замечание «{x}» снято": "«{x}» e’tirozi bartaraf etildi",
    "бассейн теперь подогревается": "basseyn endi isitiladi",
    "Заведение исправило: {what} (подтвердили {n} гостя)": "Maskan tuzatdi: {what} ({n} ta mehmon tasdiqladi)",
    "Такого замечания нет": "Bunday e’tiroz yo‘q",
    "Это замечание уже отмечено": "Bu e’tiroz allaqachon belgilangan",
    "Сейчас": "Hozir", "Тёплая": "Iliq", "С подогревом · 28°": "Isitiladi · 28°",
    "Были после ремонта: бассейн теперь подогревается, дети плавали хоть весь день.":
        "Ta’mirdan keyin bordik: basseyn endi isitiladi, bolalar kun bo‘yi suzdi.",
    "Вода в бассейне тёплая, как на новом фото заведения. Подогрев действительно поставили.":
        "Basseyndagi suv maskanning yangi suratidagidek iliq. Isitgich haqiqatan o‘rnatilibdi.",
    "Проверили сами: бассейн тёплый, малышу было комфортно. Приедем ещё.":
        "O‘zimiz tekshirdik: basseyn iliq, kichkintoyga qulay bo‘ldi. Yana kelamiz.",
    "Были на этой неделе: то, на что жаловались раньше, действительно исправили.":
        "Shu hafta bordik: oldin shikoyat qilingan narsa haqiqatan tuzatilgan.",
    "Проверили на месте — всё как на фото заведения, замечание устранено.":
        "Joyida tekshirdik — hammasi maskan suratidagidek, kamchilik bartaraf etilgan.",
    "Приезжали повторно, изменения заметны. Спасибо, что прислушались к гостям.":
        "Yana bordik, o‘zgarish sezilarli. Mehmonlarni eshitganingiz uchun rahmat.",
    "Супер место!!! Всё идеально, вода горячая, цены копейки, приезжайте все прямо сейчас.":
        "Zo‘r joy!!! Hammasi ideal, suv issiq, narxlar arzimas, hammangiz hoziroq keling.",
    # антифейк
    "Не дубликат": "Takror emas",
    "Такое фото уже загружали в Bugun": "Bunday surat Bugunga avval yuklangan",
    "Таких снимков в Bugun ещё не было": "Bunday suratlar Bugunda hali bo‘lmagan",
    "Нет фото для проверки": "Tekshirish uchun surat yo‘q",
    "Снято камерой приложения": "Ilova kamerasida olingan",
    "Демо-съёмка вместо камеры": "Kamera o‘rniga demo suratga olish",
    "Все файлы — с камеры": "Barcha fayllar kameradan",
    "Есть файлы из галереи": "Galereyadan olingan fayllar bor",
    # проверка визита
    "Место": "Joy",
    "Время съёмки": "Suratga olingan vaqt",
    "Устройство": "Qurilma",
    "GPS в файле — в {dist} от этого места": "Fayldagi GPS bu joydan {dist} uzoqda",
    "Геолокация телефона не передана": "Telefon geolokatsiyasi yuborilmagan",
    "Вы в {dist} от места (радиус {radius} м)": "Siz joydan {dist} uzoqdasiz (radius {radius} m)",
    "GPS в фото — в {dist}": "suratdagi GPS {dist} masofada",
    "в файлах нет GPS, проверили по телефону": "fayllarda GPS yo‘q, telefon bo‘yicha tekshirildi",
    "Вы в {dist} от точки · {extra}": "Siz nuqtadan {dist} masofadasiz · {extra}",
    "{n} м": "{n} m",
    "{n} км": "{n} km",
    "{n} мин назад": "{n} daqiqa oldin",
    "{n} ч назад": "{n} soat oldin",
    "{n} дн назад": "{n} kun oldin",
    "Есть файл старше {n} часов или с неверной датой": "{n} soatdan eski yoki sanasi noto‘g‘ri fayl bor",
    "Снято {ago}": "{ago} olingan",
    "Без фото и видео время не проверить": "Surat va videosiz vaqtni tekshirib bo‘lmaydi",
    "Файлы не с камеры": "Fayllar kameradan emas",
    "В файлах нет времени съёмки": "Fayllarda suratga olingan vaqt yo‘q",
    "Снято камерой, модель не указана": "Kamerada olingan, model ko‘rsatilmagan",
    "Нет снимков с камеры": "Kameradan olingan surat yo‘q",
    # люди
    "Нодира": "Nodira", "Дильноза": "Dilnoza", "Акмаль": "Akmal", "Севара": "Sevara", "Тимур": "Temur",
    "Мадина": "Madina", "Рустам": "Rustam", "Камила": "Kamila", "Бахтиёр": "Baxtiyor", "Гульнора": "Gulnora",
    "Шерзод": "Sherzod", "Гость": "Mehmon",
    # места
    "Тихая Бухта": "Tinch Qo‘ltiq", "Арчовый Сад": "Archa Bog‘i", "Лазурный Рай": "Moviy Jannat",
    "Кедровый Перевал": "Kedr Dovoni", "Снежный Барс Лодж": "Qor Qoploni Lodge", "Орлиное Гнездо": "Burgut Uyasi",
    "Родник у скал": "Qoya Bulog‘i", "Панорама Глэмп": "Panorama Glemp", "Старая Чинара": "Keksa Chinor", "Парус": "Yelkan",
    "Чарвак": "Chorvoq", "Ходжикент": "Xo‘jakent", "Чимган": "Chimyon", "Амирсой": "Amirsoy", "Бельдерсай": "Beldersoy",
    "Пляж у водохранилища": "Suv ombori bo‘yidagi plyaj",
    "Зона отдыха с бассейном": "Basseynli dam olish maskani",
    "Курорт с бассейном": "Basseynli kurort",
    "Горная база": "Tog‘ bazasi",
    "Горный отель": "Tog‘ mehmonxonasi",
    "Канатка и смотровая": "Kanat yo‘li va kuzatuv maydoni",
    "Семейные топчаны": "Oilaviy supalar",
    "Глэмпинг с бассейном": "Basseynli glemping",
    "Чайхана у реки": "Daryo bo‘yidagi choyxona",
    "Бич-клуб 16+": "Plyaj klubi 16+",
    # статусы
    "Открыт · 26°": "Ochiq · 26°", "Открыт · 24°": "Ochiq · 24°", "Открыт · 22°": "Ochiq · 22°",
    "Открыт · 23°": "Ochiq · 23°", "Открыт · 25°": "Ochiq · 25°", "Холодный · 19°": "Sovuq · 19°",
    "С подогревом · 29°": "Isitiladi · 29°", "Нет бассейна": "Basseyn yo‘q",
    "Чистая": "Toza", "Прохладная": "Salqin", "Мутная": "Loyqa", "Родник чистый": "Buloq toza",
    "Горная, холодная": "Tog‘ suvi, sovuq",
    "Свободна": "Ochiq", "Пробка у Газалкента": "G‘azalkent yonida tirbandlik",
    "Серпантин, ремонт": "Serpantin, ta’mir", "Пробки вечером": "Kechqurun tirbandlik",
    # теги
    "чисто": "toza", "цена как заявлено": "narx aytilgandek", "детям раздолье": "bolalarga maza",
    "мало тени у воды": "suv bo‘yida soya kam", "вкусная еда": "mazali taom", "много тени": "soya ko‘p",
    "парковка платная": "avtoturargoh pullik", "бассейн холодный": "basseyn sovuq",
    "цена выше заявленной": "narx aytilganidan qimmat", "тесно": "tiqilinch", "красивый вид": "chiroyli manzara",
    "свежий воздух": "musaffo havo", "тропы для детей": "bolalar uchun so‘qmoqlar", "связь слабая": "aloqa sust",
    "тёплый бассейн": "iliq basseyn", "дорого": "qimmat", "отличный сервис": "zo‘r xizmat",
    "вид на миллион": "ajoyib manzara", "очередь на канатку": "kanat yo‘liga navbat",
    "прохладно летом": "yozda salqin", "туалет так себе": "hojatxona o‘rtacha", "тихо": "tinch",
    "далеко ехать": "yo‘l uzoq", "плов огонь": "osh zo‘r", "в выходные людно": "dam olish kunlari gavjum",
    "громкая музыка": "musiqa baland", "не для детей": "bolalar uchun emas", "красиво на закате": "quyosh botishida go‘zal",
    # график и чек
    "Фев": "Fev", "Мар": "Mar", "Апр": "Apr", "Май": "May", "Июн": "Iyun", "Июл": "Iyul",
    "Вход": "Kirish", "Топчан / беседка": "Supa / ayvon", "Парковка": "Avtoturargoh", "Еда": "Ovqat", "Прочее": "Boshqa",
    # демо-отзывы
    "Приехали к десяти, топчан в тени нашли сразу. Вода тёплая и прозрачная, дети не вылезали до обеда. Заплатили ровно как написано.":
        "Soat o‘nda keldik, soyadagi supa darrov topildi. Suv iliq va tiniq, bolalar tushgacha chiqmadi. Aynan yozilganicha to‘ladik.",
    "Чисто, спасатель на месте, туалеты в порядке. За двоих взрослых и двоих детей вышло без сюрпризов, рекомендую.":
        "Toza, qutqaruvchi joyida, hojatxonalar tartibda. Ikki katta va ikki bolaga kutilmagan xarajatsiz chiqdi, tavsiya qilaman.",
    "Бассейн открыт, рядом мелкий для малышей. Еда чуть дороже, чем в городе, но порции большие.":
        "Basseyn ochiq, yonida kichkintoylar uchun sayozi bor. Ovqat shahardagidan sal qimmat, lekin porsiyalar katta.",
    "Хорошее спокойное место. Тени у самой воды мало, берите панамки и крем для детей.":
        "Yaxshi, osoyishta joy. Suv yonida soya kam, bolalarga panama va krem oling.",
    "Бассейн чистый, но с утра прохладный. Шашлык отличный, за парковку берут отдельно, об этом нигде не пишут.":
        "Basseyn toza, lekin ertalab salqin. Shashlik zo‘r, avtoturargoh uchun alohida pul olishadi, bu hech qayerda yozilmagan.",
    "Много тени под арчой, детям понравилось. К двум часам стало людно, приезжайте пораньше.":
        "Archa tagida soya ko‘p, bolalarga yoqdi. Soat ikkiga borib gavjum bo‘ldi, ertaroq keling.",
    "Неплохо для выходного, персонал вежливый. Топчаны ближе к кухне заняты с самого утра.":
        "Dam olish kuni uchun yomon emas, xodimlar xushmuomala. Oshxonaga yaqin supalar ertalabdanoq band.",
    "В рекламе бирюзовая вода и пусто, а на деле мутно и толпа. Вход 400, но с топчаном и едой вышел миллион.":
        "Reklamada moviy suv va odam yo‘q, aslida esa loyqa va olomon. Kirish 400, lekin supa va ovqat bilan million bo‘ldi.",
    "Бассейн ледяной, дети посинели за пять минут. Шезлонги платные, парковка платная, всё платное.":
        "Basseyn muzdek, bolalar besh daqiqada ko‘karib ketdi. Shezlong pullik, avtoturargoh pullik, hammasi pullik.",
    "Лучшее место на Чарваке!!! Всем советую, цены супер, вода тёплая, приезжайте обязательно.":
        "Chorvoqdagi eng zo‘r joy!!! Hammaga maslahat beraman, narxlar super, suv iliq, albatta keling.",
    "Были всей семьёй, добрались без проблем. Место соответствует фото, персонал приветливый, детям было интересно.":
        "Butun oila bilan bordik, yo‘l muammosiz. Joy suratlarga mos, xodimlar ochiqko‘ngil, bolalarga qiziqarli bo‘ldi.",
    "Отдохнули неплохо. В выходные народу прибавляется, так что лучше выезжать из Ташкента пораньше.":
        "Yomon dam olmadik. Dam olish kunlari odam ko‘payadi, shuning uchun Toshkentdan ertaroq yo‘lga chiqqan ma’qul.",
}
