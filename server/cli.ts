import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { createUser } from './admin.ts'
import { hashPassword } from './auth.ts'
import { listBackups, makeBackup, restoreBackup } from './backup.ts'
import { config } from './config.ts'
import { audit, get, openDb, run, tx } from './db.ts'
import { importXlsx, saveImage } from './questions.ts'

const [cmd, ...args] = process.argv.slice(2)
const HELP = `Buyruqlar:
  npm run cli -- create-admin Familiya Ism        administrator yaratadi, vaqtinchalik parolni ko‘rsatadi
  npm run cli -- import fayl.xlsx [rasmlar/] [--apply] [--update]
                                                  savollarni tekshiradi; --apply bilan bazaga yozadi
  npm run cli -- backup                           hozir zaxira nusxa oladi
  npm run cli -- backups                          nusxalar ro‘yxati
  npm run cli -- restore zis-….db                 nusxadan tiklaydi (avval serverni to‘xtating)
  npm run cli -- demo                             bo‘sh bazani sinov ma’lumotlari bilan to‘ldiradi`

openDb(join(config.dataDir, 'zis.db'))
const fail = (m: string): never => { console.error(m); process.exit(1) }

try {
  if (cmd === 'create-admin') {
    const [last, ...first] = args
    if (!last || !first.length) fail('Familiya va ismni yozing: npm run cli -- create-admin Karimov Anvar')
    const u = await createUser({ role: 'admin', last, first: first.join(' '), classId: null })
    audit(null, 'foydalanuvchi', `Administrator yaratildi: ${u.login}`)
    console.log(`Login: ${u.login}\nVaqtinchalik parol: ${u.password}\nBirinchi kirishda almashtiriladi.`)
  } else if (cmd === 'import') {
    const files = args.filter((a) => !a.startsWith('--'))
    const apply = args.includes('--apply')
    if (!files[0] || !existsSync(files[0])) fail('Fayl topilmadi.')
    if (files[1]) for (const n of readdirSync(files[1])) if (/\.(png|jpe?g|webp)$/i.test(n)) saveImage(n, readFileSync(join(files[1], n)))
    const r = await importXlsx(readFileSync(files[0]), { apply, update: args.includes('--update'), userId: null })
    for (const e of r.errors) console.log(`${e.row}-qator ${e.id}: ${e.errors.join('; ')}`)
    console.log(`Jami ${r.total}, to‘g‘ri ${r.ok}, xato ${r.errors.length}. ${apply ? `Yozildi: ${r.added} yangi, ${r.updated} yangilandi.` : 'Hali yozilmadi: --apply qo‘shing.'}`)
  } else if (cmd === 'backup') console.log(await makeBackup())
  else if (cmd === 'backups') for (const b of listBackups()) console.log(b.name, `${(b.size / 1e6).toFixed(1)} MB`)
  else if (cmd === 'restore') { if (!args[0]) fail('Nusxa nomini yozing.'); console.log('Tiklandi. Oldingi holat saqlandi:', await restoreBackup(basename(args[0]))) }
  else if (cmd === 'demo') await demo()
  else console.log(HELP)
} catch (e) { fail((e as Error).message) }

/** Sinov uchun o‘ylab topilgan odamlar. Haqiqiy ma’lumot yo‘q; faqat bo‘sh bazada ishlaydi. */
async function demo() {
  if (get('SELECT 1 FROM users')) fail('Bazada foydalanuvchilar bor. Sinov ma’lumotlari faqat bo‘sh bazaga qo‘shiladi.')
  const password = process.env.DEMO_PASSWORD ?? 'sinov-2026'
  const hash = await hashPassword(password)
  const add = (login: string, role: string, last: string, first: string, cls: number | null = null) =>
    Number(run('INSERT INTO users (login, pass_hash, role, first_name, last_name, class_id, must_change, created_at) VALUES (?,?,?,?,?,?,0,?)', login, hash, role, first, last, cls, Date.now()).lastInsertRowid)
  const last = ['Alimov', 'Bekova', 'Davronov', 'Ergasheva', 'Fozilov', 'G‘aniyeva', 'Hakimov', 'Ibrohimova', 'Jo‘rayev', 'Komilova', 'Latipov', 'Mirzayeva', 'Nazarov', 'Oripova', 'Po‘latov', 'Qodirova', 'Rahimov', 'Saidova', 'To‘rayev', 'Umarova', 'Valiyev', 'Xoliqova', 'Yusupov', 'Zokirova', 'Shodiyev']
  const first = ['Aziz', 'Barno', 'Doston', 'Emina', 'Farrux', 'Gulnoza', 'Hasan', 'Iroda', 'Jasur', 'Kamola', 'Laziz', 'Malika', 'Nodir', 'Ozoda', 'Parviz', 'Qunduz', 'Rustam', 'Sevara', 'Temur', 'Umida', 'Vohid', 'Xurshida', 'Yorqin', 'Zilola', 'Shahzod']
  tx(() => {
    add('admin', 'admin', 'Sinovov', 'Administrator')
    add('bosh', 'head', 'Sinovov', 'Bosh')
    const t = add('ustoz', 'teacher', 'Sinovova', 'Ustoz')
    for (const [g, l] of [[7, 'A'], [8, 'A']] as const) {
      const c = Number(run('INSERT INTO classes (grade, letter) VALUES (?,?)', g, l).lastInsertRowid)
      run('INSERT INTO teacher_classes (teacher_id, class_id) VALUES (?,?)', t, c)
      last.forEach((x, i) => add(`o${g}${String(i + 1).padStart(2, '0')}`, 'student', x, first[(i + (g === 8 ? 7 : 0)) % 25], c))
    }
    run(`UPDATE questions SET status = 'tasdiqlangan'`)
  })
  console.log(`Tayyor. Loginlar: admin, bosh, ustoz, o701–o725, o801–o825. Parol: ${password}`)
}
