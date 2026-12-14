import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useStudent } from '../context/StudentContext';
import { getAllStudents } from '../types/student';

export default function Layout() {
  const { studentId, logout } = useStudent();

  if (!studentId) {
    return <Navigate to="/" replace />;
  }

  const label = getAllStudents().find((s) => s.id === studentId)?.label ?? studentId;

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="student-badge">{label}</span>
        <nav className="app-nav">
          <NavLink to="/today">학습</NavLink>
          <NavLink to="/progress">진행률</NavLink>
          <NavLink to="/review">복습</NavLink>
        </nav>
        <button className="btn-link" onClick={logout}>
          학습자 변경
        </button>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
