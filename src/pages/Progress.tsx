import { useStudent } from '../context/StudentContext';

export default function Progress() {
  const { progress } = useStudent();

  if (!progress) return null;

  const totalStudyDays = progress.completedDates.length;
  const masteredCount = Object.keys(progress.completedDays).length;

  const completedDates = new Set(progress.completedDates);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();

  const calendarCells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1;
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return key;
    }),
  ];

  return (
    <div className="page">
      <h1>진행률</h1>
      <div className="progress-stats">
        <div className="stat-box">
          <span className="stat-value">{totalStudyDays}일</span>
          <span className="stat-label">누적 학습일수</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{masteredCount}</span>
          <span className="stat-label">누적 학습 개수</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{progress.streak}일</span>
          <span className="stat-label">연속 학습</span>
        </div>
      </div>

      <h2>
        {year}년 {month + 1}월 학습 달력
      </h2>
      <div className="calendar">
        {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
          <div key={d} className="calendar-weekday">
            {d}
          </div>
        ))}
        {calendarCells.map((dateKey, i) => (
          <div key={i} className={'calendar-cell' + (dateKey && completedDates.has(dateKey) ? ' done' : '')}>
            {dateKey ? Number(dateKey.slice(-2)) : ''}
          </div>
        ))}
      </div>
    </div>
  );
}
