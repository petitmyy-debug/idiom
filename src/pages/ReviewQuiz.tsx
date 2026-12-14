import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStudent } from '../context/StudentContext';
import { getStudentIdioms, getIdiomById, getIdiomsInDayRange, getTotalDays } from '../utils/dayIndex';
import { buildDailyQuiz, buildQuizItem, buildRangeQuiz, buildReviewQuiz } from '../utils/quizBuilder';
import QuizRunner, { type QuizItem } from '../components/quiz/QuizRunner';
import type { Idiom } from '../types/idiom';

type Mode = 'random' | 'wrong' | 'favorites' | 'weekly' | 'monthly' | 'range';

function pickRandom<T>(arr: T[]): T | undefined {
  if (arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

function isWithinDays(dateStr: string, days: number): boolean {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
  return diff <= days;
}

function isThisMonth(dateStr: string): boolean {
  const date = new Date(dateStr);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

export default function ReviewQuiz() {
  const { mode } = useParams<{ mode: Mode }>();
  const [searchParams] = useSearchParams();
  const { studentId, progress, addWrongNote, removeWrongNote, addWeeklyReview, addMonthlyReview } = useStudent();
  const navigate = useNavigate();
  const [result, setResult] = useState<{ score: number; total: number; wrongItems: QuizItem[] } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const quizItems: QuizItem[] = useMemo(() => {
    if (!progress) return [];
    const allIdioms = getStudentIdioms(studentId ?? undefined);

    if (mode === 'range') {
      const total = getTotalDays(studentId ?? undefined);
      const from = Number(searchParams.get('from'));
      const to = Number(searchParams.get('to'));
      const count = Number(searchParams.get('count'));
      if (![from, to, count].every(Number.isInteger) || from < 1 || to > total || from > to || count < 1) return [];
      return buildRangeQuiz(getIdiomsInDayRange(from, to, studentId ?? undefined), Math.min(count, 50));
    }

    if (mode === 'wrong') {
      return progress.wrongNotes
        .map((note) => {
          const idiom = getIdiomById(note.idiomId);
          if (!idiom) return null;
          return buildQuizItem(idiom, note.quizKind as QuizItem['kind']);
        })
        .filter((x): x is QuizItem => x !== null);
    }

    if (mode === 'favorites') {
      const favIdiom = pickRandom(progress.favorites.map((id) => getIdiomById(id)).filter(Boolean) as Idiom[]);
      return favIdiom ? buildDailyQuiz(favIdiom) : [];
    }

    if (mode === 'random') {
      const completedIds = Object.keys(progress.completedDays);
      const idiom = pickRandom(completedIds.map((id) => getIdiomById(id)).filter(Boolean) as Idiom[]);
      return idiom ? buildDailyQuiz(idiom) : [];
    }

    if (mode === 'weekly') {
      const pool = allIdioms.filter((i) => {
        const date = progress.completedDays[i.id];
        return date && isWithinDays(date, 7);
      });
      return buildReviewQuiz(pool.length > 0 ? pool : allIdioms);
    }

    if (mode === 'monthly') {
      const pool = allIdioms.filter((i) => {
        const date = progress.completedDays[i.id];
        return date && isThisMonth(date);
      });
      return buildReviewQuiz(pool.length > 0 ? pool : allIdioms);
    }

    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, progress, attempt]);

  if (!progress) return null;

  const title =
    mode === 'random' ? '랜덤 복습' :
    mode === 'wrong' ? '오답 복습' :
    mode === 'favorites' ? '즐겨찾기 복습' :
    mode === 'weekly' ? '주간 복습 퀴즈' :
    mode === 'monthly' ? '월간 복습 퀴즈' :
    mode === 'range' ? `${searchParams.get('from')}일차 ~ ${searchParams.get('to')}일차 복습` : '복습';

  function handleFinish(res: { score: number; total: number; wrongItems: QuizItem[] }) {
    res.wrongItems.forEach((w) =>
      addWrongNote({ idiomId: w.idiomId, quizKind: w.kind, wrongAt: new Date().toISOString() }),
    );
    if (mode === 'wrong') {
      // 오답 복습에서 맞힌 문제는 오답노트에서 제거
      const wrongKindKeys = new Set(res.wrongItems.map((w) => `${w.idiomId}:${w.kind}`));
      quizItems.forEach((item) => {
        if (!wrongKindKeys.has(`${item.idiomId}:${item.kind}`)) {
          removeWrongNote(item.idiomId, item.kind);
        }
      });
    }
    if (mode === 'weekly') {
      addWeeklyReview({
        dateKey: new Date().toISOString().slice(0, 10),
        score: res.score,
        total: res.total,
        wrongIdiomIds: res.wrongItems.map((w) => w.idiomId),
        takenAt: new Date().toISOString(),
      });
    }
    if (mode === 'monthly') {
      addMonthlyReview({
        dateKey: new Date().toISOString().slice(0, 7),
        score: res.score,
        total: res.total,
        wrongIdiomIds: res.wrongItems.map((w) => w.idiomId),
        takenAt: new Date().toISOString(),
      });
    }
    setResult(res);
  }

  if (quizItems.length === 0 && !result) {
    return (
      <div className="page">
        <h1>{title}</h1>
        <p>복습할 내용이 없어요. 범위를 다시 확인하거나 먼저 학습을 진행해 보세요!</p>
        <button className="btn-primary" onClick={() => navigate('/review')}>
          복습 메뉴로
        </button>
      </div>
    );
  }

  if (result) {
    const lastMonthly = mode === 'monthly' && progress.monthlyReviews.length >= 2
      ? progress.monthlyReviews[progress.monthlyReviews.length - 2]
      : null;

    const weakCounts = new Map<string, number>();
    progress.wrongNotes.forEach((n) => weakCounts.set(n.idiomId, (weakCounts.get(n.idiomId) ?? 0) + 1));
    const weakest = [...weakCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const weakestIdiom = weakest ? getIdiomById(weakest[0]) : null;

    return (
      <div className="page">
        <h1>{title} 결과</h1>
        <p className="score">
          {result.score} / {result.total} 문제 정답
        </p>
        {result.wrongItems.length > 0 && (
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
        )}
        {mode === 'monthly' && lastMonthly && (
          <p className="notice">
            지난달 점수: {lastMonthly.score} / {lastMonthly.total} (
            {result.score - lastMonthly.score >= 0 ? '+' : ''}
            {result.score - lastMonthly.score})
          </p>
        )}
        {mode === 'monthly' && weakestIdiom && (
          <p className="notice">추천 복습: '{weakestIdiom.title}'을 다시 살펴보면 좋아요.</p>
        )}
        <div className="result-actions">
          <button className="btn-primary" onClick={() => { setResult(null); setAttempt((a) => a + 1); }}>
            다시 풀기
          </button>
          <button className="btn-secondary" onClick={() => navigate('/review')}>
            복습 메뉴로
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>{title}</h1>
      <QuizRunner key={attempt} items={quizItems} onFinish={handleFinish} />
    </div>
  );
}
