import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { StudentId } from '../types/student';
import type { ReviewRecord, StudentProgress, WrongNoteEntry } from '../types/student';
import { loadProgress, saveProgress } from '../storage/localStorage';
import { todayDateKey } from '../utils/dayIndex';

interface StudentContextValue {
  studentId: StudentId | null;
  progress: StudentProgress | null;
  selectStudent: (id: StudentId) => void;
  logout: () => void;
  completeIdiom: (idiomId: string) => void;
  recordLesson: (idiomIds: string[], wrongEntries: WrongNoteEntry[]) => void;
  toggleFavorite: (idiomId: string) => void;
  addWrongNote: (entry: WrongNoteEntry) => void;
  removeWrongNote: (idiomId: string, quizKind: string) => void;
  addWeeklyReview: (record: ReviewRecord) => void;
  addMonthlyReview: (record: ReviewRecord) => void;
}

const StudentContext = createContext<StudentContextValue | undefined>(undefined);

function yesterdayOf(dateKey: string): string {
  const d = new Date(dateKey);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function StudentProvider({ children }: { children: ReactNode }) {
  const [studentId, setStudentId] = useState<StudentId | null>(null);
  const [progress, setProgress] = useState<StudentProgress | null>(null);

  const selectStudent = useCallback((id: StudentId) => {
    setStudentId(id);
    setProgress(loadProgress(id));
  }, []);

  const logout = useCallback(() => {
    setStudentId(null);
    setProgress(null);
  }, []);

  const persist = useCallback(
    (next: StudentProgress) => {
      if (!studentId) return;
      setProgress(next);
      saveProgress(studentId, next);
    },
    [studentId],
  );

  const completeIdiom = useCallback(
    (idiomId: string) => {
      if (!progress) return;
      const today = todayDateKey();
      const alreadyToday = progress.lastCompletedDate === today;

      if (alreadyToday) {
        // 오늘 이미 학습일수/연속학습은 반영되었으니 완료 날짜만 최신화한다(콘텐츠 순환 시에도 정상 동작).
        if (progress.completedDays[idiomId] === today) return;
        persist({ ...progress, completedDays: { ...progress.completedDays, [idiomId]: today } });
        return;
      }

      const wasYesterday = progress.lastCompletedDate === yesterdayOf(today);
      const nextStreak = wasYesterday ? progress.streak + 1 : 1;
      const completedDates = progress.completedDates.includes(today)
        ? progress.completedDates
        : [...progress.completedDates, today];
      persist({
        ...progress,
        completedDays: { ...progress.completedDays, [idiomId]: today },
        completedDates,
        streak: nextStreak,
        lastCompletedDate: today,
      });
    },
    [progress, persist],
  );

  /** 오늘 학습한 여러 항목의 완료/오답 기록을 한 번에 반영한다(연속 호출 시 상태 덮어쓰기 방지). */
  const recordLesson = useCallback(
    (idiomIds: string[], wrongEntries: WrongNoteEntry[]) => {
      if (!progress) return;
      const today = todayDateKey();
      const completedDays = { ...progress.completedDays };
      idiomIds.forEach((id) => {
        completedDays[id] = today;
      });
      const wrongNotes = [...progress.wrongNotes];
      wrongEntries.forEach((e) => {
        if (!wrongNotes.some((n) => n.idiomId === e.idiomId && n.quizKind === e.quizKind)) wrongNotes.push(e);
      });
      let { streak, lastCompletedDate, completedDates } = progress;
      if (lastCompletedDate !== today) {
        streak = lastCompletedDate === yesterdayOf(today) ? streak + 1 : 1;
        lastCompletedDate = today;
        if (!completedDates.includes(today)) completedDates = [...completedDates, today];
      }
      persist({ ...progress, completedDays, wrongNotes, streak, lastCompletedDate, completedDates });
    },
    [progress, persist],
  );

  const toggleFavorite = useCallback(
    (idiomId: string) => {
      if (!progress) return;
      const isFav = progress.favorites.includes(idiomId);
      persist({
        ...progress,
        favorites: isFav
          ? progress.favorites.filter((id) => id !== idiomId)
          : [...progress.favorites, idiomId],
      });
    },
    [progress, persist],
  );

  const addWrongNote = useCallback(
    (entry: WrongNoteEntry) => {
      if (!progress) return;
      const exists = progress.wrongNotes.some(
        (n) => n.idiomId === entry.idiomId && n.quizKind === entry.quizKind,
      );
      if (exists) return;
      persist({ ...progress, wrongNotes: [...progress.wrongNotes, entry] });
    },
    [progress, persist],
  );

  const removeWrongNote = useCallback(
    (idiomId: string, quizKind: string) => {
      if (!progress) return;
      persist({
        ...progress,
        wrongNotes: progress.wrongNotes.filter(
          (n) => !(n.idiomId === idiomId && n.quizKind === quizKind),
        ),
      });
    },
    [progress, persist],
  );

  const addWeeklyReview = useCallback(
    (record: ReviewRecord) => {
      if (!progress) return;
      persist({ ...progress, weeklyReviews: [...progress.weeklyReviews, record] });
    },
    [progress, persist],
  );

  const addMonthlyReview = useCallback(
    (record: ReviewRecord) => {
      if (!progress) return;
      persist({ ...progress, monthlyReviews: [...progress.monthlyReviews, record] });
    },
    [progress, persist],
  );

  const value = useMemo(
    () => ({
      studentId,
      progress,
      selectStudent,
      logout,
      completeIdiom,
      recordLesson,
      toggleFavorite,
      addWrongNote,
      removeWrongNote,
      addWeeklyReview,
      addMonthlyReview,
    }),
    [
      studentId,
      progress,
      selectStudent,
      logout,
      completeIdiom,
      recordLesson,
      toggleFavorite,
      addWrongNote,
      removeWrongNote,
      addWeeklyReview,
      addMonthlyReview,
    ],
  );

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudent(): StudentContextValue {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudent must be used within StudentProvider');
  return ctx;
}
