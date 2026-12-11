import type { ChoiceExercise, Exercise, InputExercise, Lesson, Rng } from '../lib/types'
import { choices } from '../lib/rng'

export const inp = (
  prompt: string,
  answer: (string | number)[] | string | number,
  solution: string[],
  extra: Partial<InputExercise> = {},
): InputExercise => ({ kind: 'input', prompt, answer: Array.isArray(answer) ? answer : [answer], solution, ...extra })

export const mc = (
  prompt: string,
  options: string[],
  answer: number,
  solution: string[],
  extra: Partial<ChoiceExercise> = {},
): ChoiceExercise => ({ kind: 'choice', prompt, choices: options, answer, solution, ...extra })

/** Generator ichida tasodifiy tartibdagi variantli savol */
export const mcr = (
  rng: Rng,
  prompt: string,
  correct: string,
  distractors: string[],
  solution: string[],
  extra: Partial<ChoiceExercise> = {},
): ChoiceExercise => ({ kind: 'choice', prompt, ...choices(rng, correct, distractors), solution, ...extra })

export const lesson = (l: Lesson) => l
export type { Exercise }
