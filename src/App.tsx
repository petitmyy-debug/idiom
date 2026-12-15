import { HashRouter, Route, Routes } from 'react-router-dom';
import { StudentProvider } from './context/StudentContext';
import Layout from './components/Layout';
import StudentSelect from './pages/StudentSelect';
import LessonList from './pages/LessonList';
import TodayLesson from './pages/TodayLesson';
import Progress from './pages/Progress';
import ReviewHub from './pages/ReviewHub';
import ReviewQuiz from './pages/ReviewQuiz';
import Admin from './pages/Admin';
import AdminGate from './components/AdminGate';
import './App.css';

export default function App() {
  return (
    <StudentProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<StudentSelect />} />
          <Route element={<Layout />}>
            <Route path="/today" element={<LessonList />} />
            <Route path="/today/:day" element={<TodayLesson />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/review" element={<ReviewHub />} />
            <Route path="/review/:mode" element={<ReviewQuiz />} />
          </Route>
          <Route path="/admin" element={<AdminGate><Admin /></AdminGate>} />
        </Routes>
      </HashRouter>
    </StudentProvider>
  );
}
