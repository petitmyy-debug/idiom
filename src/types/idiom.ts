export type IdiomType = '사자성어' | '속담' | '한자' | '한자어휘';

export interface HanjaChar {
  hanja: string;
  meaning: string;
}

export interface GradeText {
  elementary4: string;
  middle1: string;
}

export interface OXQuiz {
  statement: string;
  answer: boolean;
  explanation: string;
}

export interface MultipleChoiceQuiz {
  question: string;
  choices: string[];
  answer: number; // index
  explanation: string;
}

export interface SituationChoiceQuiz {
  question: string;
  choices: string[];
  answer: number; // index
  explanation: string;
}

export interface BlankQuiz {
  question: string; // e.g. "塞翁之□" or 속담 빈칸
  choices: string[];
  answer: number; // index
  explanation: string;
}

export interface IdiomQuiz {
  ox: OXQuiz;
  multipleChoice: MultipleChoiceQuiz;
  situationChoice: SituationChoiceQuiz;
  blank: BlankQuiz;
}

export interface Idiom {
  id: string;
  day: number;
  type: IdiomType;
  title: string;
  hanja?: string; // 사자성어만 해당
  characters?: HanjaChar[]; // 사자성어만 해당
  meaning: string;
  explanation: GradeText;
  example: GradeText;
  quiz: IdiomQuiz;
}

export type QuizKind = 'ox' | 'multipleChoice' | 'situationChoice' | 'blank';
