import { lessons as originalLessons } from './curriculum.ts';
import { extendedLessons } from './extended-curriculum.ts';

export const lessons = [...originalLessons, ...extendedLessons];
export type { Lesson } from './curriculum.ts';
