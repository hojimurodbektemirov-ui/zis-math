import { run } from './db.ts'

/** Xato qilingan mavzular “Xatolar ustida ishlash” ro‘yxatiga tushadi (oldin o‘zlashtirilgan bo‘lsa ham). */
export function markWeak(userId: number, topics: Iterable<string>, source: string, at = Date.now()) {
  for (const t of new Set(topics)) {
    run(`INSERT INTO mastery (user_id, topic_id, status, source, updated_at, review_due) VALUES (?,?,'weak',?,?,NULL)
         ON CONFLICT (user_id, topic_id) DO UPDATE SET status = 'weak', source = excluded.source, updated_at = excluded.updated_at, review_due = NULL`, userId, t, source, at)
  }
}
