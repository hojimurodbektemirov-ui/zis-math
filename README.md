# ZIS-math

Zafar International School uchun matematika o‘quv platformasi: 1–11-sinf matematika, algebra va geometriya, olimpiadaga tayyorgarlik, IRN Respublika olimpiadasi, Milliy sertifikat, SAT Math va AP (Calculus AB/BC, Statistics).

Interfeys o‘zbek tilida, rus va ingliz tillari ham bor. SAT va AP darslari imtihon tilida — ingliz tilida.

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 107 ta test: har bir dars, har bir masala generatori 150 xil variantda tekshiriladi
npm run build    # dist/ — istalgan statik hostingga qo‘yiladi
```

`main` branchga push qilinganda GitHub Actions testlarni o‘tkazadi va saytni GitHub Pages’ga chiqaradi (Settings → Pages → Source: GitHub Actions).

## Nimalar bor (MVP)

| Bo‘lim | Darslar | Alohida imkoniyat |
|---|---|---|
| 1–4-sinf matematika | 8 | son o‘qi, shakllar chizmasi |
| 5–6-sinf matematika | 5 | kasrlarni har qanday ko‘rinishda qabul qilish |
| 7–11-sinf algebra va geometriya | 18 | slayderli interaktiv grafiklar |
| Olimpiada | 4 | invariant, Dirixle, qoldiqlar, kombinatorika |
| IRN olimpiadasi | 3 | saralash formatidagi sinov: 20 test, 60 daqiqa, 5 balldan, o‘tish 70 |
| Milliy sertifikat | 3 | Y-1, Y-2, O savol turlari |
| SAT Math | 5 | Digital SAT moduli: 22 savol, 35 daqiqa |
| AP | 5 | Calculus AB, BC va Statistics |

Har bir dars: qisqa nazariya, qoida, yechilgan misol, so‘ng cheksiz mashq. Masalalarning aksariyati generator — har safar yangi sonlar bilan chiqadi.

## Dizayn: uchta o‘yin bitta saytda

- **Shahar** (`src/city/`, bosh sahifa) — 3D orolda boshida faqat ZIS maktabi turadi, qolgani XP bilan quriladi. Birinchi uy: 10 XP asos, 50 g‘isht devor, 60 tom, 80 oddiy uy, 100 bo‘yoq, 200 ikki qavat. Bosqichlar: 2 000 Shahar, 10 000 Katta shahar (1 mln aholi, elchixonalar), 25 000 Poytaxt, 50 000 Sivilizatsiya. Xalq so‘ragan 14 bino (do‘kon, hammom, bozor 500 XP, park, teatr…) hamyondagi XP ga quriladi, bosqich esa jami XP dan hisoblanadi va pasaymaydi. Hamma son va joylashuv `civ.ts` da, binolar modeli `town/` da. 3D (three.js) alohida bo‘lakda yuklanadi; u kelguncha yoki WebGL bo‘lmasa tayyor rasm turadi, uni `scripts/city-shots.mjs` oladi. Yo‘nalish sahifalaridagi sinf binolari (`img/b*.webp`) eski sahnadan qolgan rasmlar.
- **ZIS maktabi** (`src/city/zis/`) — orol markazidagi maktab binosi va hovlisi, egasi bergan 3D fayldan metrma-metr ko‘chirilgan (`model.ts`). Arqon maydoni (tezkor bellashuv, `spots.tsx`) va charxpalakli park (sinus tajribasi) xalq so‘raganda quriladi.
- **Tajribalar** (`src/lenta/`, `/tajriba`) — 15 ta tortib ko‘riladigan tajriba, 1-sinfdan 11-sinfgacha. Har biri o‘z darsining boshida ham turadi.
- **Bellashuv** (`src/arqon/`, `/bellashuv`) — arqon tortish: kompyuterga qarshi yoki doskada ikki jamoa (chap jamoa 1–4, o‘ng jamoa 7–0 tugmalari). Maktab rejimida ustoz bergan kod shu yerda kiritiladi.

Ranglar va o‘lchamlar `src/index.css` boshida, yo‘nalish ranglari `src/lib/tone.ts` da. “Ko‘zni asrash” rejimida harakat butunlay to‘xtaydi.

## ZIS oilasidan olingan imkoniyatlar

- **3 ta ko‘rinish rejimi** (ZIS English va ProStudent kabi): oddiy, ko‘zni asrash (iliq ranglar, harakatsiz) va qorong‘i. Tanlov brauzerda saqlanadi.
- **Hamkorlar footeri** (ZIS English footeri kabi): Zafar International School, ZIS English, ProStudent, AttestatsiyaPRO va “Ishlab chiqdi: ZIS IT Department”.
- **ProStudent’dan:** kunlik mukofot (n-kun → n×10 XP, 30 kunlik yo‘l), “Sinfda ko‘rsatish” (darsni proyektorga to‘liq ekranda), emoji-avatar va ism, chop etiladigan sertifikat, oflayn rejim va telefonga o‘rnatish (PWA).

## Dunyodagi platformalardan nima olindi va qanday yaxshilandi

| Platforma | Olingan g‘oya | ZIS-math’da |
|---|---|---|
| IXL | Cheksiz parametrli mashq | Har bir generator testda 150 variantda tekshiriladi, javob har doim to‘g‘ri |
| Khan Academy | Mahorat darajalari | 3 daraja: Tanishildi → Ko‘nikma (80%+) → O‘zlashtirildi (ketma-ket 2 marta 100%) |
| Brilliant | Interaktiv tushuntirish | Slayder bilan funksiya grafigini o‘zgartirish (Desmos uslubida, lekin dars ichida) |
| AoPS | Olimpiada fikrlash | Mavzu bo‘yicha tuzilgan olimpiada bo‘limi, yechim har doim qadamma-qadam |
| Duolingo | Har kunlik odat | XP va ketma-ket kunlar, lekin ortiqcha o‘yinlashtirishsiz |
| — | Mahalliy imtihonlar | IRN va Milliy sertifikat formatlari — xorijiy platformalarda yo‘q |

Qo‘shimcha: birinchi xatodan keyin yana bir imkoniyat beriladi, maslahatlar bittadan ochiladi, xato qilingan mavzular “Xatolar ustida ishlash” ro‘yxatiga tushadi, javoblar o‘zbekcha yozuvda (vergulli o‘nli kasr `2,5`, kasr `3/4`, aralash son `1 1/2`) qabul qilinadi.

## Yangi dars qo‘shish

Darslar `src/content/` ichida TypeScript faylda. Masala — oddiy obyekt yoki generator funksiya:

```ts
(rng) => {
  const a = int(rng, 2, 9), b = int(rng, 2, 9)
  return inp(`$${a} \\cdot ${b} = \\,?$`, a * b, [`$${a}\\cdot ${b} = ${a * b}$`])
}
```

Formulalar `$...$` ichida LaTeX (KaTeX). `npm test` har bir yangi masalani avtomatik tekshiradi.

## Manbalar

- zafar-school.uz (hozir texnik ishlar rejimida) va maktab Telegram kanali — ranglar, “Iqtidor granti” testi uslubi.
- Baxriddin Davlatmurodov ustoz haqidagi ma’lumot — maktab Telegram posti.
- IRN formati — irnolympiad.uz (saralash: 20 yopiq test, 60 daqiqa, 100 ball, 70+; superfinal: 20 test + 5 ochiq masala).
- Milliy sertifikat savol turlari va ballari — BMBA matematika spetsifikatsiyasi.

Barcha masalalar shu loyiha uchun yangidan tuzilgan, boshqa platformalardan ko‘chirilmagan.

## Yo‘l xaritasi

1. **Kontentni kengaytirish (ustoz bilan):** har bir sinf uchun davlat dasturining barcha boblari; har bobga 3–5 dars. Baxriddin ustozning SAT materiallari asosida har bir SAT domeniga 5+ dars va to‘liq 2 modulli sinov.
2. **Akkaunt va bulut:** o‘quvchi/o‘qituvchi/ota-ona rollari, natijalarni serverda saqlash, Telegram orqali kirish.
3. **O‘qituvchi kabineti:** sinfga topshiriq berish, kim qaysi mavzuda qiynalayotganini ko‘rish, IRN/SAT sinovlari natijalari jadvali.
4. **Moslashuvchan mashq:** xato qilingan masala turlarini oraliq takrorlash (spaced repetition), boshlang‘ich diagnostik test.
5. **Ochiq masalalar va isbotlar:** IRN superfinali va olimpiada uchun yozma yechimni o‘qituvchi tekshiradigan rejim.
6. **Video va jonli darslar:** har bir darsga ustozning qisqa videosi, YouTube/Telegram integratsiyasi.
7. **Mobil ilova (PWA):** oflayn rejim, bildirishnomalar.

## Maktab bo‘limi (server bilan)

Oylik imtihon, musobaqa, xatolar ustida ishlash va hisobotlar `server/` va `src/school/` da. O‘rnatish va ishlatish: [docs/MAKTAB.md](docs/MAKTAB.md).
