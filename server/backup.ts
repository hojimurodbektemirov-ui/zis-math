import Database from 'better-sqlite3'
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { config } from './config.ts'
import { stopContests } from './contests.ts'
import { closeDb, dbFile, get, openDb, rawDb, run, SCHEMA_VERSION } from './db.ts'
import { bad, DAY, notFound } from './util.ts'

const NAME = /^zis-\d{4}-\d{2}-\d{2}_\d{6}(-oldin)?\.db$/
const stamp = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export function listBackups() {
  if (!existsSync(config.backupDir)) return []
  return readdirSync(config.backupDir).filter((n) => NAME.test(n)).map((name) => { const s = statSync(join(config.backupDir, name)); return { name, size: s.size, at: s.mtimeMs } }).sort((a, b) => b.at - a.at)
}
export function backupPath(name: string) {
  if (!NAME.test(name) || !existsSync(join(config.backupDir, name))) throw notFound('Zaxira nusxa topilmadi.')
  return join(config.backupDir, name)
}

/** Nusxa butunmi va shu dastur o‘qiy oladimi? */
export function checkBackup(path: string) {
  let db: Database.Database | undefined
  try {
    db = new Database(path, { readonly: true, fileMustExist: true })
    if (db.pragma('integrity_check', { simple: true }) !== 'ok') throw new Error('integrity')
    if ((db.pragma('user_version', { simple: true }) as number) > SCHEMA_VERSION) throw new Error('version')
    return { users: (db.prepare('SELECT count(*) AS n FROM users').get() as { n: number }).n }
  } catch (e) {
    throw bad((e as Error).message === 'version' ? 'Nusxa dasturning yangiroq versiyasida olingan. Avval dasturni yangilang.' : 'Zaxira nusxa buzilgan, undan tiklab bo‘lmaydi.')
  } finally { db?.close() }
}

/** Ishlab turgan bazadan nusxa: imtihon paytida ham xavfsiz. Har nusxa darhol tekshiriladi. */
export async function makeBackup(suffix = ''): Promise<string> {
  mkdirSync(config.backupDir, { recursive: true, mode: 0o700 })
  const name = `zis-${stamp()}${suffix}.db`
  const path = join(config.backupDir, name)
  await rawDb().backup(`${path}.tmp`)
  // Nusxa bitta fayl bo‘lsin: WAL rejimi o‘chiriladi
  const copy = new Database(`${path}.tmp`)
  copy.pragma('journal_mode = DELETE')
  copy.close()
  checkBackup(`${path}.tmp`)
  renameSync(`${path}.tmp`, path)
  const old = Date.now() - config.backupKeepDays * DAY
  // Oxirgi uchta nusxa yoshidan qat’i nazar qoladi
  for (const b of listBackups().slice(3)) if (b.at < old) rmSync(join(config.backupDir, b.name))
  return name
}

/** Tiklash: hozirgi baza avval “-oldin” nusxasiga olinadi, keyin almashtiriladi. Hamma qayta kiradi. */
export async function restoreBackup(name: string) {
  const from = backupPath(name)
  checkBackup(from)
  if (get(`SELECT 1 FROM attempts WHERE status = 'active' LIMIT 1`)) throw bad('Hozir imtihon ketyapti. Tiklashdan oldin uni yoping.')
  const file = dbFile()
  // Avval nusxa olib qo‘yiladi: “-oldin” nusxasi yaratilganda eski nusxalar, jumladan shu fayl ham tozalanishi mumkin
  copyFileSync(from, `${file}.new`)
  const safety = await makeBackup('-oldin')
  stopContests()
  closeDb()
  for (const s of ['-wal', '-shm']) rmSync(file + s, { force: true })
  renameSync(`${file}.new`, file)
  openDb(file)
  run('DELETE FROM sessions')
  return safety
}

let last = ''
/** Har daqiqada chaqiriladi: belgilangan soatda bir marta, server o‘chiq bo‘lgan kunlarda esa yoqilishi bilan nusxa oladi */
export async function dailyBackup(now = new Date()) {
  const day = stamp(now).slice(0, 10)
  if (last === day) return
  const newest = listBackups()[0]
  const overdue = !newest || now.getTime() - newest.at > DAY + 3600_000
  if (!overdue && (now.getHours() < config.backupHour || stamp(new Date(newest.at)).slice(0, 10) === day)) return
  last = day
  try { await makeBackup() } catch (e) { last = ''; throw e }
}
