import { join, resolve } from 'node:path'

/** Barcha sozlamalar muhit o‘zgaruvchilaridan olinadi (namuna: .env.example). */
const env = process.env
const root = resolve(import.meta.dirname, '..')
const dataDir = resolve(env.DATA_DIR ?? join(root, 'data'))

export interface Config {
  port: number
  host: string
  dataDir: string
  backupDir: string
  lecturesDir: string
  webDir: string
  /** Oylik imtihon ochiladigan tarmoqlar (CIDR, vergul bilan) */
  schoolNetworks: string[]
  /** Ishonchli proksi manzillari. Bo‘sh bo‘lsa, X-Forwarded-For hisobga olinmaydi. */
  trustProxy: string | false
  cookieSecure: boolean
  backupKeepDays: number
  backupHour: number
}

/** Maktabdagi ichki tarmoqlar: server maktabda tursa, qo‘shimcha sozlash shart emas. */
const PRIVATE = '127.0.0.0/8,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,::1/128,fc00::/7,fe80::/10'

export const config: Config = {
  port: Number(env.PORT ?? 8080),
  host: env.HOST ?? '0.0.0.0',
  dataDir,
  backupDir: resolve(env.BACKUP_DIR ?? join(dataDir, 'backups')),
  lecturesDir: resolve(env.LECTURES_DIR ?? join(dataDir, 'maruza')),
  webDir: resolve(env.WEB_DIR ?? join(root, 'dist')),
  schoolNetworks: (env.SCHOOL_NETWORKS || PRIVATE).split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: env.TRUST_PROXY || false,
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE !== '0' : env.NODE_ENV === 'production',
  backupKeepDays: Number(env.BACKUP_KEEP_DAYS ?? 30),
  backupHour: Number(env.BACKUP_HOUR ?? 2),
}
