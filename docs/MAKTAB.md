# Maktab platformasi: o‘rnatish va ishlatish

Ochiq mashqlar sayti (GitHub Pages) o‘zgarmagan holda ishlaydi. Bu hujjat unga qo‘shilgan maktab bo‘limi haqida: oylik imtihon, dars ichidagi musobaqa, xatolar ustida ishlash, hisobotlar. Bu bo‘lim maktabning o‘z serverida ishlaydi, chunki to‘g‘ri javoblar va o‘quvchi natijalari brauzerda yoki ochiq repoda turmasligi kerak.

## 1. O‘rnatish (Docker bilan)

Kerak: Linux server (2 yadro, 2 GB xotira yetadi), Docker, serverga yo‘naltirilgan domen, ochiq 80 va 443 portlar.

```bash
git clone https://github.com/hojimurodbektemirov-ui/zis-math.git && cd zis-math
cp .env.example .env            # DOMAIN va kerak bo‘lsa SCHOOL_NETWORKS yoziladi
mkdir -p data && sudo chown 1000:1000 data
docker compose up -d --build
docker compose exec app node server/cli.ts create-admin Familiya Ism
```

Oxirgi buyruq administrator logini va vaqtinchalik parolini bir marta ko‘rsatadi. Sayt: `https://DOMEN/#/maktab`.

Docker’siz: Node 22.18 yoki yangirog‘i, `npm ci && npm run build:school`, keyin `deploy/zis-math.service` va oldiga Caddy (`deploy/Caddyfile`).

**Majburiy tekshiruv.** Telefonni mobil internetga ulab (maktab Wi-Fi’sidan emas), sinov o‘quvchisi bilan kiring. Bosh sahifada “Imtihon faqat maktab kompyuterlarida ochiladi” yozuvi chiqishi kerak. Chiqmasa, `SCHOOL_NETWORKS` yoki proksi noto‘g‘ri sozlangan.

## 2. Birinchi ishga tushirish tartibi

1. **Administrator**: sinflarni qo‘shadi, “Sinf ro‘yxatini kiritish” orqali o‘quvchilarni kiritadi, chiqqan login-parol varaqasini chop etadi. O‘qituvchi va bosh o‘qituvchi loginlarini yaratadi, o‘qituvchiga sinf biriktiradi.
2. **Bosh o‘qituvchi**: “Savollar”, “Jadvaldan yuklash”. Avval `rasmlar/` papkasidagi hamma rasm, keyin Excel fayllar birma-bir tanlanadi. Serverning o‘zida tezroq: `npm run cli -- import fayl.xlsx rasmlar/ --apply`. Hamma savol “qoralama” bo‘lib kiradi. Ko‘rib chiqib tasdiqlaydi (bittalab yoki kitob, mavzu, tur filtri bo‘yicha birdaniga). “Mavzular va sinflar”da mavzularning sinfini to‘g‘rilaydi.
3. Ma’ruzalar: `maruza/` papkasi (79 ta PDF va `manifest.json`) serverdagi `data/maruza/` ga nusxalanadi. Qayta ishga tushirish shart emas.
4. **O‘qituvchi**: imtihon yaratadi yoki musobaqa boshlaydi.

Savollar bazasi, rasmlar va ma’ruzalar **repoga qo‘shilmaydi**: repo ochiq, imtihon javoblari hammaga ko‘rinib qoladi.

### Savol turlari

Turi jadvaldagi `turi` ustunida yoziladi (bo‘sh bo‘lsa, test).

| `turi` | Javob | Qayerda chiqadi |
| --- | --- | --- |
| `test` | `variant_a` … `variant_d`, `togri_javob`da harf | imtihon, musobaqa, mashq |
| `moslashtirish` | `variant_a` … `variant_f`, `togri_javob`da harf | faqat mashq |
| `yozma` | variantlar bo‘sh, `togri_javob`da javobning o‘zi (formula `$…$` ichida) | “Masalalar to‘plami”, javobi son bo‘lsa mashqda ham |

- Yozma va moslashtirish savollarida `foydalanish` faqat `mashq` bo‘ladi: imtihon varianti 4 javobli testdan tuziladi.
- Yozma javobni sayt faqat aniq son bo‘lganda o‘zi tekshiradi (`3/4`, `0,75`, `1 1/2`, `2√3`, `3π`, bir nechta ildiz). Ifoda, oraliq, isbot va “kasrni qisqartiring” kabi savollar mashqqa tushmaydi, ular “Masalalar to‘plami”da javobi bilan turadi.
- Mashqda yangi test va yozma savollar navbatma-navbat olinadi.
- “Masalalar to‘plami”da o‘quvchi javobni o‘zi ochadi, ball qo‘yilmaydi. Test savollari u yerda ko‘rinmaydi.

## 3. Zaxira nusxa va tiklash

- Har kecha soat 2:00 da `data/backups/` ga olinadi, darhol butunligi tekshiriladi, 30 kun saqlanadi. Server o‘sha paytda o‘chiq bo‘lsa, yoqilganda olinadi.
- Disk buzilsa, nusxa ham yo‘qoladi. Shuning uchun haftada bir marta “Zaxira nusxalar” sahifasidan yuklab, boshqa joyda saqlang. Faylda ismlar va ballar bor, uni ochiq joyga qo‘ymang.
- Tiklash: administrator sahifasida “Shundan tiklash”. Sayt ochilmasa: `docker compose stop app && docker compose run --rm app node server/cli.ts restore zis-….db && docker compose start app`.
- **Ishga tushirishdan oldin bir marta sinab ko‘ring:** nusxa oling, bitta sinov o‘quvchisini qo‘shing, tiklang, o‘quvchi yo‘qolganini tekshiring.

## 4. Yangilash

`git pull && docker compose up -d --build`. Avval nusxa oling. Imtihon yoki musobaqa vaqtida yangilamang.

## 5. Dasturchi o‘zi tekshirishi shart bo‘lgan joylar

Texnik topshiriqda aytilganidek, kod Claude yordamida yozilgan va odam ko‘rigidan o‘tishi kerak.

| Nima | Qayerda | Sinovi |
| --- | --- | --- |
| Kirish, parol, sessiya, maktab tarmog‘i | `server/auth.ts` | `server/test/rest.test.ts`, “kirish va rollar” |
| Rollar: `config.roles` yozilmagan yo‘l yopiq | `server/auth.ts`, `onRequest` | o‘sha yerda |
| Variant tuzish | `server/variants.ts`, `createAttempt` (`exams.ts`) | `exam.test.ts`, “variant” |
| Ball hisoblash | `countScore` (`exams.ts`), `points` (`teams.ts`) | “ball”, “ball qoidasi” |
| To‘g‘ri javob ochiq imtihonda chiqmasligi | `publicItem`, `/result` (`exams.ts`) | “maxfiylik” |
| Kech kelgan javoblar | `PUT /answers` (`exams.ts`) | “vaqt tugasa…” |
| Tiklash | `server/backup.ts` | “zaxira nusxa” |

`npm test` hamma sinovni, `npm run load` 100 o‘quvchilik yuk sinovini ishga tushiradi. Bo‘sh bazada mashq qilish uchun: `DATA_DIR=/tmp/zis npm run cli -- import … --apply`, `DATA_DIR=/tmp/zis npm run cli -- demo`, `DATA_DIR=/tmp/zis npm run server`.

## 6. Topshiriqda aytilmagan, men tanlagan qoidalar

- O‘quvchining vaqti u imtihonga **o‘zi kirgan** paytdan boshlanadi.
- Vaqt tugaganda aloqasi yo‘q kompyuterdagi javoblar yana 10 daqiqa qabul qilinadi (faqat vaqt tugashidan oldin belgilangani) va o‘qituvchiga “kechikkan javoblar” deb ko‘rinadi. Belgilangan vaqtni kompyuterning o‘zi aytadi, shuning uchun bu qaydni ko‘zdan kechiring.
- Qayta ruxsat berilsa, oxirgi urinish hisobga olinadi.
- Eslatib ko‘rishda 3 savoldan 2 tasi to‘g‘ri bo‘lsa, mavzu o‘zlashtirilgan bo‘lib qoladi.
- Mashqda savol yetmasa, “musobaqa” savollari ham ishlatiladi. “Imtihon” savollari mashq va musobaqaga hech qachon tushmaydi.
- Musobaqada to‘g‘ri javob 8 soniya turadi, keyin navbatdagi savol o‘zi ochiladi. O‘qituvchi “To‘xtab turish”ni bossa, kutadi.
- Jamoaviy musobaqaga kamida 6 o‘quvchi kerak (2 jamoa, 3 kishidan).
- **Hafta masalasi**: dushanba 00:00 da (Toshkent) har sinf darajasiga bitta masala o‘zi tanlanadi: tasdiqlangan, javobi son bo‘lgan yozma masala, avval C, tugasa B daraja. O‘quvchi bir marta javob beradi, to‘g‘ri javob va yechim keyingi dushanba ochiladi. Shu hafta masala mashqda ham, “Masalalar”da ham chiqmaydi. Bosh o‘qituvchi uni birinchi javobgacha almashtira oladi (Masalalar, “Hafta masalasi”).
- **Nishonlar**: 8 tur, har birida 3 daraja. Natijalar tarixidan hisoblanadi, faqat o‘quvchining o‘ziga ko‘rinadi, bahoga ta’sir qilmaydi. Chegaralar `server/week.ts` dagi `BADGES` da.

## 7. Maktab hal qilishi kerak

1. 80 daqiqa va 20/12/8 nisbat ma’qulmi? Ikkalasi imtihon yaratishda o‘zgaradi.
2. 40 ballik natija maktab bahosiga qanday o‘tkaziladi? Hozir ball va foiz ko‘rsatiladi, baho qo‘yilmaydi.
3. Mavzular qaysi sinfga tegishli? Bazadagi taqsimot taxminiy.
4. Server qayerda turadi? O‘quvchi ma’lumotlarini saqlash bo‘yicha maktab yuristi bilan maslahatlashing.
5. **Savollar zaxirasi.** Imtihon uchun har mavzuning har darajasida o‘rtacha 4 ta savol bor. 40 savolli imtihonga kamida 5 mavzu kerak, 3 oylik takrorlamaslik qoidasi tufayli o‘sha mavzudan keyingi oy yana imtihon olish uchun yangi test savollari qo‘shilishi lozim. Yozma masalalar bu zaxiraga kirmaydi.

## 8. Hozircha qilinmagan (4-bosqich)

Telegram orqali ota-onaga hisobot (bot kaliti va ota-onalar roziligi kerak), imtihonda yozma javobli savollar.
