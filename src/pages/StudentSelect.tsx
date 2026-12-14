import { useNavigate } from 'react-router-dom';
import { getAllStudents, type StudentId } from '../types/student';
import { useStudent } from '../context/StudentContext';

export default function StudentSelect() {
  const { selectStudent } = useStudent();
  const navigate = useNavigate();

  function handleSelect(id: StudentId) {
    selectStudent(id);
    navigate('/today');
  }

  return (
    <div className="page center">
      <h1>오늘의 사자성어 · 속담 · 한자</h1>
      <p className="subtitle">누가 학습할까요?</p>
      <div className="student-select">
        {getAllStudents().map((s) => (
          <button key={s.id} className="student-card" onClick={() => handleSelect(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
