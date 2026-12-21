import type { SolidKind } from '../components/Solid3D'
import type { T } from '../lib/types'

export interface AtlasParam { key: 'a' | 'b' | 'h' | 'r'; label: string; min: number; max: number; value: number }
export interface AtlasValue { label: T; tex: string; value: (p: Record<string, number>) => number }

export interface AtlasSolid {
  id: SolidKind
  name: T
  grade: T
  tag: T
  desc: T
  color: string
  params: AtlasParam[]
  values: AtlasValue[]
  lesson: string
}

const pi = Math.PI
const lbl = { V: { uz: 'Hajm', ru: 'Объём', en: 'Volume' }, S: { uz: 'To‘la sirt', ru: 'Полная поверхность', en: 'Surface area' } }

/** Geometriya atlasi: 10–11-sinf stereometriyasidagi asosiy jismlar va ularning formulalari. */
export const atlas: AtlasSolid[] = [
  {
    id: 'cube', color: '#c94f6d', lesson: 'g10-solids',
    name: { uz: 'Kub', ru: 'Куб', en: 'Cube' }, grade: { uz: '10-sinf · ko‘pyoqlik', ru: '10 класс · многогранник', en: 'Grade 10 · polyhedron' },
    tag: { uz: '6 ta yoq, hammasi kvadrat', ru: '6 граней, все квадраты', en: 'six faces, all squares' },
    desc: { uz: 'Barcha qirralari teng bo‘lgan to‘g‘ri burchakli parallelepiped: 6 yoq, 12 qirra, 8 uch.', ru: 'Прямоугольный параллелепипед с равными рёбрами: 6 граней, 12 рёбер, 8 вершин.', en: 'A box with all edges equal: 6 faces, 12 edges, 8 vertices.' },
    params: [{ key: 'a', label: 'a', min: 1, max: 8, value: 4 }],
    values: [
      { label: lbl.V, tex: 'V = a^3', value: (p) => p.a ** 3 },
      { label: lbl.S, tex: 'S = 6a^2', value: (p) => 6 * p.a ** 2 },
      { label: { uz: 'Diagonal', ru: 'Диагональ', en: 'Diagonal' }, tex: 'd = a\\sqrt{3}', value: (p) => p.a * Math.sqrt(3) },
    ],
  },
  {
    id: 'box', color: '#d9893b', lesson: 'g10-solids',
    name: { uz: 'Parallelepiped', ru: 'Параллелепипед', en: 'Rectangular box' }, grade: { uz: '10-sinf · ko‘pyoqlik', ru: '10 класс · многогранник', en: 'Grade 10 · polyhedron' },
    tag: { uz: 'qarama-qarshi yoqlari teng', ru: 'противоположные грани равны', en: 'opposite faces are equal' },
    desc: { uz: 'Hamma yoqlari to‘g‘ri to‘rtburchak. Uchta o‘lcham: uzunlik, eni va balandligi.', ru: 'Все грани — прямоугольники. Три измерения: длина, ширина и высота.', en: 'Every face is a rectangle. Three dimensions: length, width and height.' },
    params: [{ key: 'a', label: 'a', min: 1, max: 8, value: 5 }, { key: 'b', label: 'b', min: 1, max: 8, value: 3 }, { key: 'h', label: 'c', min: 1, max: 8, value: 4 }],
    values: [
      { label: lbl.V, tex: 'V = abc', value: (p) => p.a * p.b * p.h },
      { label: lbl.S, tex: 'S = 2(ab + bc + ca)', value: (p) => 2 * (p.a * p.b + p.b * p.h + p.h * p.a) },
      { label: { uz: 'Diagonal', ru: 'Диагональ', en: 'Diagonal' }, tex: 'd = \\sqrt{a^2 + b^2 + c^2}', value: (p) => Math.hypot(p.a, p.b, p.h) },
    ],
  },
  {
    id: 'prism', color: '#2f7d62', lesson: 'g10-solids',
    name: { uz: 'Muntazam prizma', ru: 'Правильная призма', en: 'Regular prism' }, grade: { uz: '10-sinf · ko‘pyoqlik', ru: '10 класс · многогранник', en: 'Grade 10 · polyhedron' },
    tag: { uz: 'asosi muntazam oltiburchak', ru: 'в основании правильный шестиугольник', en: 'a regular hexagon base' },
    desc: { uz: 'Ikki teng asos parallel tekisliklarda yotadi, yon yoqlari to‘g‘ri to‘rtburchak.', ru: 'Два равных основания в параллельных плоскостях, боковые грани — прямоугольники.', en: 'Two equal bases in parallel planes, rectangular side faces.' },
    params: [{ key: 'a', label: 'a', min: 1, max: 6, value: 3 }, { key: 'h', label: 'h', min: 1, max: 8, value: 6 }],
    values: [
      { label: { uz: 'Asos yuzi', ru: 'Площадь основания', en: 'Base area' }, tex: 'S_{asos} = \\frac{3\\sqrt3}{2}a^2', value: (p) => (3 * Math.sqrt(3) / 2) * p.a ** 2 },
      { label: lbl.V, tex: 'V = S_{asos}\\cdot h', value: (p) => (3 * Math.sqrt(3) / 2) * p.a ** 2 * p.h },
      { label: { uz: 'Yon sirt', ru: 'Боковая поверхность', en: 'Lateral area' }, tex: 'S_{yon} = 6ah', value: (p) => 6 * p.a * p.h },
    ],
  },
  {
    id: 'pyramid', color: '#a3164a', lesson: 'g10-solids',
    name: { uz: 'Piramida', ru: 'Пирамида', en: 'Pyramid' }, grade: { uz: '10-sinf · ko‘pyoqlik', ru: '10 класс · многогранник', en: 'Grade 10 · polyhedron' },
    tag: { uz: 'yon yoqlari bitta uchga yig‘iladi', ru: 'боковые грани сходятся в одной вершине', en: 'side faces meet at one apex' },
    desc: { uz: 'Asosi kvadrat bo‘lgan muntazam piramida. Apofema — yon yoqning balandligi.', ru: 'Правильная пирамида с квадратным основанием. Апофема — высота боковой грани.', en: 'A regular pyramid on a square base. The slant height is the height of a side face.' },
    params: [{ key: 'a', label: 'a', min: 1, max: 8, value: 6 }, { key: 'h', label: 'h', min: 1, max: 8, value: 4 }],
    values: [
      { label: lbl.V, tex: 'V = \\frac13 a^2 h', value: (p) => (p.a ** 2 * p.h) / 3 },
      { label: { uz: 'Apofema', ru: 'Апофема', en: 'Slant height' }, tex: 'l = \\sqrt{h^2 + (a/2)^2}', value: (p) => Math.hypot(p.h, p.a / 2) },
      { label: lbl.S, tex: 'S = a^2 + 2al', value: (p) => p.a ** 2 + 2 * p.a * Math.hypot(p.h, p.a / 2) },
    ],
  },
  {
    id: 'cylinder', color: '#3a6fa8', lesson: 'g11-volumes',
    name: { uz: 'Silindr', ru: 'Цилиндр', en: 'Cylinder' }, grade: { uz: '11-sinf · aylanish jismi', ru: '11 класс · тело вращения', en: 'Grade 11 · solid of revolution' },
    tag: { uz: 'to‘g‘ri to‘rtburchak aylanganda', ru: 'вращение прямоугольника', en: 'a spinning rectangle' },
    desc: { uz: 'To‘g‘ri to‘rtburchakni bir tomoni atrofida aylantirishdan hosil bo‘ladi.', ru: 'Получается вращением прямоугольника вокруг стороны.', en: 'Made by spinning a rectangle around one of its sides.' },
    params: [{ key: 'r', label: 'r', min: 1, max: 5, value: 3 }, { key: 'h', label: 'h', min: 1, max: 8, value: 6 }],
    values: [
      { label: lbl.V, tex: 'V = \\pi r^2 h', value: (p) => pi * p.r ** 2 * p.h },
      { label: { uz: 'Yon sirt', ru: 'Боковая поверхность', en: 'Lateral area' }, tex: 'S_{yon} = 2\\pi r h', value: (p) => 2 * pi * p.r * p.h },
      { label: lbl.S, tex: 'S = 2\\pi r(r + h)', value: (p) => 2 * pi * p.r * (p.r + p.h) },
    ],
  },
  {
    id: 'cone', color: '#6a4fa8', lesson: 'g11-volumes',
    name: { uz: 'Konus', ru: 'Конус', en: 'Cone' }, grade: { uz: '11-sinf · aylanish jismi', ru: '11 класс · тело вращения', en: 'Grade 11 · solid of revolution' },
    tag: { uz: 'to‘g‘ri burchakli uchburchak aylanganda', ru: 'вращение прямоугольного треугольника', en: 'a spinning right triangle' },
    desc: { uz: 'To‘g‘ri burchakli uchburchakni kateti atrofida aylantirishdan hosil bo‘ladi. l — yasovchi.', ru: 'Получается вращением прямоугольного треугольника вокруг катета. l — образующая.', en: 'Made by spinning a right triangle around a leg. l is the slant height.' },
    params: [{ key: 'r', label: 'r', min: 1, max: 5, value: 3 }, { key: 'h', label: 'h', min: 1, max: 8, value: 4 }],
    values: [
      { label: lbl.V, tex: 'V = \\frac13 \\pi r^2 h', value: (p) => (pi * p.r ** 2 * p.h) / 3 },
      { label: { uz: 'Yasovchi', ru: 'Образующая', en: 'Slant height' }, tex: 'l = \\sqrt{r^2 + h^2}', value: (p) => Math.hypot(p.r, p.h) },
      { label: lbl.S, tex: 'S = \\pi r(r + l)', value: (p) => pi * p.r * (p.r + Math.hypot(p.r, p.h)) },
    ],
  },
  {
    id: 'sphere', color: '#e0a526', lesson: 'g11-volumes',
    name: { uz: 'Shar', ru: 'Шар', en: 'Sphere' }, grade: { uz: '11-sinf · aylanish jismi', ru: '11 класс · тело вращения', en: 'Grade 11 · solid of revolution' },
    tag: { uz: 'markazdan barcha nuqtalar teng uzoqlikda', ru: 'все точки равноудалены от центра', en: 'every point equally far from the centre' },
    desc: { uz: 'Yarim doirani diametri atrofida aylantirishdan hosil bo‘ladi.', ru: 'Получается вращением полукруга вокруг диаметра.', en: 'Made by spinning a half-disc around its diameter.' },
    params: [{ key: 'r', label: 'r', min: 1, max: 5, value: 3 }],
    values: [
      { label: lbl.V, tex: 'V = \\frac43 \\pi r^3', value: (p) => (4 / 3) * pi * p.r ** 3 },
      { label: lbl.S, tex: 'S = 4\\pi r^2', value: (p) => 4 * pi * p.r ** 2 },
      { label: { uz: 'Katta doira yuzi', ru: 'Площадь большого круга', en: 'Great-circle area' }, tex: 'S_0 = \\pi r^2', value: (p) => pi * p.r ** 2 },
    ],
  },
]
