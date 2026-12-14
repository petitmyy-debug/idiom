import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStudent } from '../context/StudentContext';
import { getDailyCount, getLessonIdioms, getTotalDays } from '../utils/dayIndex';
import { getStudentTypes } from '../types/student';

export default function LessonList() {
  const { studentId, progress } = useStudent();
  const sid = studentId ?? undefined;
  const days = useMemo(() => {
    const total = getTotalDays(sid);
    return Array.from({ length: total }, (_, i) => ({ day: i + 1, idioms: getLessonIdioms(i + 1, sid) }));
  }, [sid]);

  if (!progress) return null;

  const count = getDailyCount(sid);
  const isDone = (ids: string[]) => ids.length > 0 && ids.every((id) => progress.completedDays[id]);
  const doneDays = days.filter((d) => isDone(d.idioms.map((i) => i.id))).length;
  const nextDay = days.find((d) => !isDone(d.idioms.map((i) => i.id)));

  return (
    <div className="page">
      <h1>학습</h1>
      <p className="notice">
        하루 학습량: {getStudentTypes(sid).filter((t) => (count[t] ?? 0) > 0).map((t) => `${t} ${count[t]}개`).join(' + ')}. 전체 {days.length}일차 중 {doneDays}일차를 완료했어요.
      </p>
      {nextDay && (
        <Link className="btn-primary" to={`/today/${nextDay.day}`}>
          이어서 학습하기 ({nextDay.day}일차)
        </Link>
      )}
      <div className="day-grid">
        {days.map(({ day, idioms }) => {
          const done = isDone(idioms.map((i) => i.id));
          return (
            <Link key={day} className={'day-card' + (done ? ' done' : '')} to={`/today/${day}`}>
              <strong>
                {day}일차 {done && '✓'}
              </strong>
              <span className="day-titles">{idioms.map((i) => (i.type === '한자' ? i.hanja : i.title)).join(', ')}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
