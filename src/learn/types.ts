// Course content model. Lesson text uses a tiny markup: blank line = new paragraph,
// lines starting "- " are bullets, **bold** is bold.
export type Section = 'basic' | 'safety' | 'protection' | 'advanced';
export interface Question {
  q: string;
  options: string[];
  answer: number;          // index into options
  why: string;             // shown after answering
  operator?: boolean;      // only asked on the operator track
}
export interface Drill {
  scen?: string;           // scenario to open in the sim
  text: string;            // what to practice
  soon?: boolean;          // sim mechanic arrives in phase 2
}
export interface Module {
  id: string;              // m01…
  ref: string;             // the matching HSI topic number, for cross-reference
  section: Section;
  title: string;
  core: string;            // everyone reads this
  operator: string;        // operator track adds this
  quiz: Question[];
  drill: Drill;
}
export const SECTIONS: { id: Section; name: string }[] = [
  { id: 'basic', name: 'Basic distribution' },
  { id: 'safety', name: 'Electrical safety' },
  { id: 'protection', name: 'System protection' },
  { id: 'advanced', name: 'Advanced distribution' },
];
