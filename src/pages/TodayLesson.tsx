import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStudent } from '../context/StudentContext';
import { getLessonIdioms, getTotalDays } from '../utils/dayIndex';
import { buildDailyQuiz } from '../utils/quizBuilder';
import { getGradeTextKey } from '../types/student';
import QuizRunner, { type QuizItem } from '../components/quiz/QuizRunner';

type Step = 'lesson' | 'quiz' | 'result';

export default function TodayLesson() {
  const { day } = useParams<{ day: string }>();
  return <LessonView key={day} day={Number(day)} />;
}

function LessonView({ day }: { day: number }) {
  const { studentId, progress, recordLesson, toggleFavorite } = useStudent();
  const totalDays = useMemo(() => getTotalDays(studentId ?? undefined), [studentId]);
  const idioms = useMemo(() => getLessonIdioms(day, studentId ?? undefined), [day, studentId]);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<Step>('lesson');
  const [result, setResult] = useState<{ score: number; total: number; wrongItems: QuizItem[] } | null>(null);
  const idiom = idioms[index];
  if (!Number.isInteger(day) || day < 1 || day > totalDays || !idiom) {
    return (
      <div className="page">
        <p>존재하지 않는 일차예요.</p>
        <Link className="btn-secondary" to="/today">학습 목록으로</Link>
      </div>
    );
  }

  if (!studentId || !progress) return null;

  const isLast = index === idioms.length - 1;
  const grade = getGradeTextKey(studentId);
  const isFavorite = progress.favorites.includes(idiom.id);
  const isDayCompleted = idioms.every((i) => progress.completedDays[i.id]);

  function handleFinishQuiz(res: { score: number; total: number; wrongItems: QuizItem[] }) {
    recordLesson(
      idioms.map((i) => i.id),
      res.wrongItems.map((w) => ({ idiomId: w.idiomId, quizKind: w.kind, wrongAt: new Date().toISOString() })),
    );
    setResult(res);
    setStep('result');
  }

  return (
    <div className="page">
      {step === 'lesson' && (
        <section className="lesson-card">
          <div className="lesson-header">
            <span className="badge">
              {idiom.type}
              {idioms.length > 1 ? ` ${index + 1}/${idioms.length}` : ''}
            </span>
            <button
              className={'fav-btn' + (isFavorite ? ' active' : '')}
              onClick={() => toggleFavorite(idiom.id)}
              aria-label="즐겨찾기"
            >
              {isFavorite ? '★' : '☆'}
            </button>
          </div>
          <p className="day-label">{day}일차</p>
          {idiom.type === '한자' ? (
            <>
              <h1 className="big-hanja">{idiom.hanja}</h1>
              <p className="hanja-title">{idiom.title}</p>
            </>
          ) : (
            <>
              <h1>{idiom.title}</h1>
              {idiom.hanja && <p className="hanja-title">{idiom.hanja}</p>}
            </>
          )}
          <p className="meaning">{idiom.meaning}</p>

          <h2>쉬운 설명</h2>
          <p>{idiom.explanation[grade]}</p>

          {idiom.characters && (
            <>
              <h2>{idiom.type === '한자' ? '글자 정보' : '한자 풀이'}</h2>
              <table className="hanja-table">
                <thead>
                  <tr>
                    <th>한자</th>
                    <th>의미</th>
                  </tr>
                </thead>
                <tbody>
                  {idiom.characters.map((c, i) => (
                    <tr key={i}>
                      <td>{c.hanja}</td>
                      <td>{c.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {idiom.example[grade] && (
            <>
              <h2>예문</h2>
              <p className="example">{idiom.example[grade]}</p>
            </>
          )}

          {isDayCompleted && <p className="notice">이미 완료한 일차예요. 다시 풀어봐도 좋아요!</p>}

          <div className="choice-row">
            {index > 0 && (
              <button className="btn-secondary" onClick={() => setIndex(index - 1)}>
                이전
              </button>
            )}
            {isLast ? (
              <button className="btn-primary" onClick={() => setStep('quiz')}>
                퀴즈 풀기
              </button>
            ) : (
              <button className="btn-primary" onClick={() => setIndex(index + 1)}>
                다음
              </button>
            )}
          </div>
        </section>
      )}

      {step === 'quiz' && (
        <QuizRunner items={idioms.flatMap((i) => buildDailyQuiz(i))} onFinish={handleFinishQuiz} />
      )}

      {step === 'result' && result && (
        <section className="result-card">
          <h1>학습 완료!</h1>
          <p className="score">
            {result.score} / {result.total} 문제 정답
          </p>
          {result.wrongItems.length > 0 ? (
            <>
              <h2>틀린 문제 해설</h2>
              <ul className="explanation-list">
                {result.wrongItems.map((w, i) => (
                  <li key={i}>
                    <strong>{w.idiomTitle}</strong>: {w.explanation}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>모든 문제를 맞혔어요! 🎉</p>
          )}
          <p className="streak-info">현재 연속 학습: {progress.streak}일</p>
          <div className="result-actions">
            {day < totalDays && (
              <Link className="btn-primary" to={`/today/${day + 1}`}>
                {day + 1}일차 학습하기
              </Link>
            )}
            <Link className="btn-secondary" to="/today">
              학습 목록으로
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
