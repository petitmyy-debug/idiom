import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStudent } from '../context/StudentContext';
import { getTotalDays } from '../utils/dayIndex';

export default function ReviewHub() {
  const { studentId, progress } = useStudent();
  const navigate = useNavigate();
  const totalDays = getTotalDays(studentId ?? undefined);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(Math.min(5, totalDays));
  const [questionCount, setQuestionCount] = useState(10);
  const [error, setError] = useState<string | null>(null);
  if (!progress) return null;

  function startRange() {
    if (![from, to, questionCount].every(Number.isInteger) || from < 1 || to > totalDays || from > to) {
      setError(`1 ~ ${totalDays}일차 안에서 시작 일차가 끝 일차보다 크지 않게 입력해 주세요.`);
      return;
    }
    if (questionCount < 1 || questionCount > 50) {
      setError('문제 수는 1 ~ 50개로 입력해 주세요.');
      return;
    }
    navigate(`/review/range?from=${from}&to=${to}&count=${questionCount}`);
  }

  const completedCount = Object.keys(progress.completedDays).length;
  const wrongCount = progress.wrongNotes.length;
  const favoriteCount = progress.favorites.length;

  return (
    <div className="page">
      <h1>복습</h1>
      <section className="range-form">
        <strong>일차 범위 복습</strong>
        <label>
          <input type="number" min={1} max={totalDays} value={from} onChange={(e) => setFrom(Number(e.target.value))} />
          일차 ~
        </label>
        <label>
          <input type="number" min={1} max={totalDays} value={to} onChange={(e) => setTo(Number(e.target.value))} />
          일차
        </label>
        <label>
          문제 수
          <input type="number" min={1} max={50} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} />
          개
        </label>
        <button className="btn-primary" onClick={startRange}>
          복습 문제 만들기
        </button>
        {error && <p className="notice">{error}</p>}
        <span className="menu-sub">전체 {totalDays}일차까지 있어요. 학습하지 않은 일차도 고를 수 있어요.</span>
      </section>
      <div className="review-menu">
        <Link className="review-menu-item" to="/review/random" aria-disabled={completedCount === 0}>
          <span>🔀 랜덤 복습</span>
          <span className="menu-sub">완료한 학습 {completedCount}개 중 랜덤</span>
        </Link>
        <Link className="review-menu-item" to="/review/wrong" aria-disabled={wrongCount === 0}>
          <span>📝 오답 복습</span>
          <span className="menu-sub">오답노트 {wrongCount}개</span>
        </Link>
        <Link className="review-menu-item" to="/review/favorites" aria-disabled={favoriteCount === 0}>
          <span>⭐ 즐겨찾기 복습</span>
          <span className="menu-sub">즐겨찾기 {favoriteCount}개</span>
        </Link>
        <Link className="review-menu-item" to="/review/weekly">
          <span>📅 주간 복습 퀴즈</span>
          <span className="menu-sub">최근 7일 학습 내용, 5문제</span>
        </Link>
        <Link className="review-menu-item" to="/review/monthly">
          <span>🗓️ 월간 복습 퀴즈</span>
          <span className="menu-sub">이번 달 학습 내용, 5문제</span>
        </Link>
      </div>
    </div>
  );
}
