import type { Idiom, QuizKind } from '../types/idiom';
import type { QuizItem } from '../components/quiz/QuizRunner';

export function buildDailyQuiz(idiom: Idiom): QuizItem[] {
  return [
    {
      idiomId: idiom.id,
      idiomTitle: idiom.title,
      kind: 'ox',
      prompt: idiom.quiz.ox.statement,
      answer: idiom.quiz.ox.answer,
      explanation: idiom.quiz.ox.explanation,
    },
    {
      idiomId: idiom.id,
      idiomTitle: idiom.title,
      kind: 'multipleChoice',
      prompt: idiom.quiz.multipleChoice.question,
      choices: idiom.quiz.multipleChoice.choices,
      answer: idiom.quiz.multipleChoice.answer,
      explanation: idiom.quiz.multipleChoice.explanation,
    },
    {
      idiomId: idiom.id,
      idiomTitle: idiom.title,
      kind: 'situationChoice',
      prompt: idiom.quiz.situationChoice.question,
      choices: idiom.quiz.situationChoice.choices,
      answer: idiom.quiz.situationChoice.answer,
      explanation: idiom.quiz.situationChoice.explanation,
    },
    {
      idiomId: idiom.id,
      idiomTitle: idiom.title,
      kind: 'blank',
      prompt: idiom.quiz.blank.question,
      choices: idiom.quiz.blank.choices,
      answer: idiom.quiz.blank.answer,
      explanation: idiom.quiz.blank.explanation,
    },
  ];
}

export function buildQuizItem(idiom: Idiom, kind: QuizKind): QuizItem {
  switch (kind) {
    case 'ox':
      return {
        idiomId: idiom.id,
        idiomTitle: idiom.title,
        kind,
        prompt: idiom.quiz.ox.statement,
        answer: idiom.quiz.ox.answer,
        explanation: idiom.quiz.ox.explanation,
      };
    case 'multipleChoice':
      return {
        idiomId: idiom.id,
        idiomTitle: idiom.title,
        kind,
        prompt: idiom.quiz.multipleChoice.question,
        choices: idiom.quiz.multipleChoice.choices,
        answer: idiom.quiz.multipleChoice.answer,
        explanation: idiom.quiz.multipleChoice.explanation,
      };
    case 'situationChoice':
      return {
        idiomId: idiom.id,
        idiomTitle: idiom.title,
        kind,
        prompt: idiom.quiz.situationChoice.question,
        choices: idiom.quiz.situationChoice.choices,
        answer: idiom.quiz.situationChoice.answer,
        explanation: idiom.quiz.situationChoice.explanation,
      };
    case 'blank':
    default:
      return {
        idiomId: idiom.id,
        idiomTitle: idiom.title,
        kind: 'blank',
        prompt: idiom.quiz.blank.question,
        choices: idiom.quiz.blank.choices,
        answer: idiom.quiz.blank.answer,
        explanation: idiom.quiz.blank.explanation,
      };
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 복습 퀴즈(주간/월간) 5문제 구성: OX 1, 객관식 2, 상황 맞추기 1, 빈칸 채우기 1 */
export function buildReviewQuiz(pool: Idiom[]): QuizItem[] {
  if (pool.length === 0) return [];
  const plan: QuizKind[] = ['ox', 'multipleChoice', 'multipleChoice', 'situationChoice', 'blank'];
  const shuffledPool = shuffle(pool);

  return plan.map((kind, i) => buildQuizItem(shuffledPool[i % shuffledPool.length], kind));
}

/** 범위 복습용: 풀에서 무작위로 골라 4가지 유형을 돌려 가며 count문제를 만든다. 풀이 작으면 같은 항목에서 다른 유형을 낸다. */
export function buildRangeQuiz(pool: Idiom[], count: number): QuizItem[] {
  if (pool.length === 0 || count <= 0) return [];
  const kinds: QuizKind[] = ['ox', 'multipleChoice', 'situationChoice', 'blank'];
  const order = shuffle(pool);
  return Array.from({ length: count }, (_, i) => {
    const idiom = order[i % order.length];
    const kind = kinds[((i % order.length) + Math.floor(i / order.length)) % kinds.length];
    return buildQuizItem(idiom, kind);
  });
}
