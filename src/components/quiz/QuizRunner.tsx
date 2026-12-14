import { useState } from 'react';
import type { QuizKind } from '../../types/idiom';

export interface QuizItem {
  idiomId: string;
  idiomTitle: string;
  kind: QuizKind;
  prompt: string; // statement/question 텍스트
  choices?: string[]; // OX는 없음(예/아니오로 처리)
  answer: number | boolean;
  explanation: string;
}

interface QuizRunnerProps {
  items: QuizItem[];
  onFinish: (result: { score: number; total: number; wrongItems: QuizItem[] }) => void;
}

export default function QuizRunner({ items, onFinish }: QuizRunnerProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | boolean | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [wrongItems, setWrongItems] = useState<QuizItem[]>([]);

  const item = items[index];
  if (!item) return null;

  const isCorrect = selected === item.answer;

  function handleSelect(value: number | boolean) {
    if (revealed) return;
    setSelected(value);
    setRevealed(true);
    const correct = value === item.answer;
    if (correct) setScore((s) => s + 1);
    else setWrongItems((w) => [...w, item]);
  }

  function handleNext() {
    const isLast = index === items.length - 1;
    if (isLast) {
      const finalScore = isCorrect ? score : score; // score already updated on select
      onFinish({ score: finalScore, total: items.length, wrongItems });
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setRevealed(false);
  }

  return (
    <div className="quiz-card">
      <p className="quiz-progress">
        문제 {index + 1} / {items.length} · <strong>{item.idiomTitle}</strong>
      </p>
      <p className="quiz-prompt">{item.prompt}</p>

      {item.kind === 'ox' ? (
        <div className="quiz-choices">
          {[true, false].map((val) => (
            <button
              key={String(val)}
              className={
                'quiz-choice-btn' +
                (revealed && val === item.answer ? ' correct' : '') +
                (revealed && selected === val && val !== item.answer ? ' wrong' : '')
              }
              disabled={revealed}
              onClick={() => handleSelect(val)}
            >
              {val ? '⭕ 맞다' : '❌ 아니다'}
            </button>
          ))}
        </div>
      ) : (
        <div className="quiz-choices">
          {item.choices?.map((choice, i) => (
            <button
              key={i}
              className={
                'quiz-choice-btn' +
                (revealed && i === item.answer ? ' correct' : '') +
                (revealed && selected === i && i !== item.answer ? ' wrong' : '')
              }
              disabled={revealed}
              onClick={() => handleSelect(i)}
            >
              {i + 1}. {choice}
            </button>
          ))}
        </div>
      )}

      {revealed && (
        <div className={'quiz-feedback' + (isCorrect ? ' correct' : ' wrong')}>
          <p>{isCorrect ? '✅ 정답입니다!' : '❌ 오답입니다.'}</p>
          <p className="quiz-explanation">{item.explanation}</p>
          <button className="btn-primary" onClick={handleNext}>
            {index === items.length - 1 ? '결과 보기' : '다음 문제'}
          </button>
        </div>
      )}
    </div>
  );
}
