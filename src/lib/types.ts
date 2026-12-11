export type Lang = 'uz' | 'ru' | 'en'

/** Matn: oddiy satr (o'zbekcha) yoki bir nechta tildagi variantlar. */
export type T = string | { uz: string; ru?: string; en?: string }

export type Figure =
  | { type: 'rect'; w: number; h: number; unit?: string }
  | { type: 'right-triangle'; a: number | string; b: number | string; c: number | string }
  | { type: 'triangle-angles'; A: number | string; B: number | string; C: number | string }
  | { type: 'number-line'; from: number; to: number; marks: number[] }
  | { type: 'circle'; r: number | string; label?: string }

export interface ExerciseBase {
  prompt: string
  figure?: Figure
  hints?: string[]
  /** Qadamma-qadam yechim (har bir qator $...$ formulalarni qo'llaydi). */
  solution: string[]
}

export interface ChoiceExercise extends ExerciseBase {
  kind: 'choice'
  choices: string[]
  /** to'g'ri javob indeksi */
  answer: number
}

export interface InputExercise extends ExerciseBase {
  kind: 'input'
  /** Qabul qilinadigan javoblar. Sonlar son sifatida taqqoslanadi (kasr, o'nli kasr, vergul). */
  answer: (string | number)[]
  /** Kiritish maydoni yonidagi izoh, masalan "x =" */
  label?: string
  /** O'lchov birligi yoki format bo'yicha maslahat */
  unit?: string
}

export type Exercise = ChoiceExercise | InputExercise

export type Rng = () => number
export type ExerciseSource = Exercise | ((rng: Rng) => Exercise)

export type TheoryBlock =
  | { type: 'text'; body: string }
  | { type: 'rule'; title?: string; body: string }
  | { type: 'example'; title?: string; problem: string; steps: string[] }
  | {
      type: 'graph'
      caption: string
      /** a — slayder parametri */
      fn: (x: number, a: number) => number
      param?: { name: string; min: number; max: number; step: number; value: number }
      xRange?: [number, number]
      yRange?: [number, number]
      formula: (a: number) => string
    }

export interface Lesson {
  id: string
  title: T
  summary: T
  minutes: number
  theory: TheoryBlock[]
  practice: ExerciseSource[]
  /** Bir mashg'ulotda nechta masala beriladi */
  sessionSize?: number
  /** Ushbu dars materiallari qaysi tilda yozilgan */
  contentLang?: Lang
}

export interface Unit {
  id: string
  title: T
  lessons: Lesson[]
}

export type TrackGroup = 'primary' | 'middle' | 'high' | 'exam'

export interface ExamFormat {
  questions: number
  minutes: number
  pointsPerQuestion: number
  passScore: number
  note: T
}

export interface Track {
  id: string
  group: TrackGroup
  grade?: number
  subject: 'math' | 'algebra' | 'geometry' | 'olympiad' | 'irn' | 'ms' | 'sat' | 'ap'
  title: T
  short: T
  description: T
  units: Unit[]
  exam?: ExamFormat
}
