import type { Lesson, Track, Unit } from '../lib/types'
import { apTrack } from './ap'
import { highTracks } from './high'
import { irnTrack } from './irn'
import { middleTracks } from './middle'
import { msTrack } from './ms'
import { olympiadTrack } from './olympiad'
import { primaryTracks } from './primary'
import { satTrack } from './sat'

export const gradeTracks: Track[] = [...primaryTracks, ...middleTracks, ...highTracks]
/** Olimpiada bo‘limi: fikrlash masalalari va IRN Respublika olimpiadasi bir joyda. */
export const olympiadTracks: Track[] = [olympiadTrack, irnTrack]
/** Imtihonlar: Milliy sertifikat, SAT va AP. */
export const examTracks: Track[] = [msTrack, satTrack, apTrack]
export const allTracks: Track[] = [...gradeTracks, ...olympiadTracks, ...examTracks]
export const isOlympiad = (t: Track) => olympiadTracks.includes(t)

export interface LessonRef { lesson: Lesson; unit: Unit; track: Track }
export const lessonIndex = new Map<string, LessonRef>()
for (const track of allTracks) for (const unit of track.units) for (const lesson of unit.lessons) lessonIndex.set(lesson.id, { lesson, unit, track })

export const trackById = (id: string) => allTracks.find((t) => t.id === id)
export const lessonsOf = (t: Track) => t.units.flatMap((u) => u.lessons)
