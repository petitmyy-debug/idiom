import { useState } from 'react';
import type { Idiom, IdiomType, HanjaChar } from '../types/idiom';
import { addCustomIdiom, generateIdiomId, getCustomIdioms, removeCustomIdiom } from '../storage/customIdioms';
import { autoGenerateIdiom, findDictionaryEntry } from '../utils/autoGenerate';
import { getAllIdioms, getDailyCount } from '../utils/dayIndex';
import { ALL_CONTENT_TYPES, getAllStudents, type DailyCount, type StudentId } from '../types/student';
import {
  clearDailyCountOverride,
  getDailyCountOverride,
  setDailyCountOverride,
} from '../storage/dailyCountOverrides';
import { addCustomStudent, getCustomStudents, removeCustomStudent } from '../storage/customStudents';
import { resetProgress } from '../storage/localStorage';

/** 기존 콘텐츠(기본 제공 + 커스텀)에 이미 등록된 제목인지 확인한다. 공백 차이는 무시한다. */
function isDuplicateTitle(title: string, extraTitles: string[] = []): boolean {
  const target = title.trim();
  return [...getAllIdioms().map((i) => i.title), ...extraTitles].some((t) => t.trim() === target);
}

interface ChoiceQuizForm {
  question: string;
  choices: [string, string, string, string];
  answer: number;
  explanation: string;
}

function emptyChoiceQuiz(): ChoiceQuizForm {
  return { question: '', choices: ['', '', '', ''], answer: 0, explanation: '' };
}

function ChoiceQuizFields({
  title,
  value,
  onChange,
}: {
  title: string;
  value: ChoiceQuizForm;
  onChange: (next: ChoiceQuizForm) => void;
}) {
  return (
    <fieldset className="form-fieldset">
      <legend>{title}</legend>
      <label>
        문제
        <input value={value.question} onChange={(e) => onChange({ ...value, question: e.target.value })} />
      </label>
      {value.choices.map((c, i) => (
        <label key={i} className="choice-row">
          <input
            type="radio"
            name={`${title}-answer`}
            checked={value.answer === i}
            onChange={() => onChange({ ...value, answer: i })}
          />
          보기 {i + 1}
          <input
            value={c}
            onChange={(e) => {
              const choices = [...value.choices] as ChoiceQuizForm['choices'];
              choices[i] = e.target.value;
              onChange({ ...value, choices });
            }}
          />
        </label>
      ))}
      <label>
        해설
        <input value={value.explanation} onChange={(e) => onChange({ ...value, explanation: e.target.value })} />
      </label>
    </fieldset>
  );
}

type BulkResultStatus = 'added' | 'notFound' | 'duplicate';
interface BulkResult {
  title: string;
  type: IdiomType;
  status: BulkResultStatus;
}

function BulkGenerateSection({ onGenerated }: { onGenerated: () => void }) {
  const [idiomLines, setIdiomLines] = useState('');
  const [proverbLines, setProverbLines] = useState('');
  const [results, setResults] = useState<BulkResult[] | null>(null);

  function parseLines(text: string): string[] {
    return text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  }

  function handleGenerate() {
    const titles: { title: string; type: IdiomType }[] = [
      ...parseLines(idiomLines).map((title) => ({ title, type: '사자성어' as IdiomType })),
      ...parseLines(proverbLines).map((title) => ({ title, type: '속담' as IdiomType })),
    ];

    const nextResults: BulkResult[] = [];
    const addedThisRun: string[] = [];
    for (const { title, type } of titles) {
      if (isDuplicateTitle(title, addedThisRun)) {
        nextResults.push({ title, type, status: 'duplicate' });
        continue;
      }
      const generated = autoGenerateIdiom(title, type);
      if (!generated) {
        nextResults.push({ title, type, status: 'notFound' });
        continue;
      }
      addCustomIdiom({ id: generateIdiomId(title), ...generated });
      addedThisRun.push(title);
      nextResults.push({ title, type, status: 'added' });
    }
    setResults(nextResults);
    onGenerated();
  }

  return (
    <section className="form-fieldset">
      <h2>목록으로 자동 생성</h2>
      <p className="notice">
        사전에 등록된 사자성어/속담이면 뜻·한자·예문·퀴즈 4종을 자동으로 만들어 추가합니다. 사전에 없는 제목은
        건너뛰고 아래에 목록으로 보여주니, 그 항목은 아래 "직접 입력"으로 채워주세요.
      </p>
      <label>
        사자성어 목록 (한 줄에 하나씩)
        <textarea
          rows={4}
          value={idiomLines}
          onChange={(e) => setIdiomLines(e.target.value)}
          placeholder={'새옹지마\n우공이산\n고진감래'}
        />
      </label>
      <label>
        속담 목록 (한 줄에 하나씩)
        <textarea
          rows={4}
          value={proverbLines}
          onChange={(e) => setProverbLines(e.target.value)}
          placeholder={'티끌 모아 태산\n우물 안 개구리'}
        />
      </label>
      <div className="form-actions">
        <button type="button" className="btn-primary" onClick={handleGenerate}>
          자동 생성 실행
        </button>
      </div>

      {results && (
        <div>
          <p className="form-success">
            {results.filter((r) => r.status === 'added').length}개 자동 생성 완료 /{' '}
            {results.filter((r) => r.status === 'duplicate').length}개는 이미 등록되어 건너뜀 /{' '}
            {results.filter((r) => r.status === 'notFound').length}개는 사전에 없어 건너뜀
          </p>
          <ul className="custom-idiom-list">
            {results.map((r, i) => (
              <li key={i}>
                <span>
                  [{r.type}] {r.title}
                </span>
                <span>
                  {r.status === 'added'
                    ? '✅ 추가됨'
                    : r.status === 'duplicate'
                      ? '🚫 이미 등록됨 (중복)'
                      : '⚠️ 사전에 없음 (직접 입력 필요)'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function ManualAddSection({ onAdded }: { onAdded: () => void }) {
  const [type, setType] = useState<IdiomType>('사자성어');
  const [title, setTitle] = useState('');
  const [hanja, setHanja] = useState('');
  const [characters, setCharacters] = useState<HanjaChar[]>([{ hanja: '', meaning: '' }]);
  const [meaning, setMeaning] = useState('');
  const [explElementary4, setExplElementary4] = useState('');
  const [explMiddle1, setExplMiddle1] = useState('');
  const [exampleElementary4, setExampleElementary4] = useState('');
  const [exampleMiddle1, setExampleMiddle1] = useState('');

  const [oxStatement, setOxStatement] = useState('');
  const [oxAnswer, setOxAnswer] = useState(true);
  const [oxExplanation, setOxExplanation] = useState('');

  const [multipleChoice, setMultipleChoice] = useState<ChoiceQuizForm>(emptyChoiceQuiz());
  const [situationChoice, setSituationChoice] = useState<ChoiceQuizForm>(emptyChoiceQuiz());
  const [blank, setBlank] = useState<ChoiceQuizForm>(emptyChoiceQuiz());

  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  function updateCharacter(i: number, field: keyof HanjaChar, value: string) {
    setCharacters((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
  }

  function fillFromDictionary() {
    const entry = findDictionaryEntry(title);
    if (!entry) {
      setError('사전에서 해당 제목을 찾지 못했습니다. 뜻/한자를 직접 입력해주세요.');
      return;
    }
    setType(entry.type);
    setMeaning(entry.meaning);
    if (entry.hanja) setHanja(entry.hanja);
    if (entry.characters) setCharacters(entry.characters);
    setError(null);
  }

  function resetForm() {
    setType('사자성어');
    setTitle('');
    setHanja('');
    setCharacters([{ hanja: '', meaning: '' }]);
    setMeaning('');
    setExplElementary4('');
    setExplMiddle1('');
    setExampleElementary4('');
    setExampleMiddle1('');
    setOxStatement('');
    setOxAnswer(true);
    setOxExplanation('');
    setMultipleChoice(emptyChoiceQuiz());
    setSituationChoice(emptyChoiceQuiz());
    setBlank(emptyChoiceQuiz());
  }

  function validate(): string | null {
    if (!title.trim()) return '제목을 입력해주세요.';
    if (isDuplicateTitle(title)) return `"${title.trim()}"은(는) 이미 등록된 항목입니다. 중복 등록할 수 없습니다.`;
    if (!meaning.trim()) return '뜻을 입력해주세요.';
    if (!explElementary4.trim() || !explMiddle1.trim()) return '학년별 쉬운 설명을 모두 입력해주세요.';
    if (!exampleElementary4.trim() || !exampleMiddle1.trim()) return '학년별 예문을 모두 입력해주세요.';
    if (!oxStatement.trim() || !oxExplanation.trim()) return 'O/X 문제를 입력해주세요.';
    for (const [label, q] of [
      ['객관식', multipleChoice],
      ['상황 맞추기', situationChoice],
      ['빈칸 채우기', blank],
    ] as const) {
      if (!q.question.trim() || q.choices.some((c) => !c.trim()) || !q.explanation.trim()) {
        return `${label} 문제의 모든 항목을 입력해주세요.`;
      }
    }
    if (type === '한자' && !hanja.trim()) return '한자 글자를 입력해주세요.';
    if (
      (type === '사자성어' || type === '한자어휘') &&
      (!hanja.trim() || characters.some((c) => !c.hanja.trim() || !c.meaning.trim()))
    ) {
      return `${type}의 한자와 한자 풀이를 모두 입력해주세요.`;
    }
    return null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      setSavedMessage(null);
      return;
    }
    setError(null);

    const idiom: Omit<Idiom, 'day'> = {
      id: generateIdiomId(title),
      type,
      title: title.trim(),
      ...(type === '사자성어' || type === '한자어휘' ? { hanja: hanja.trim(), characters } : {}),
      ...(type === '한자' ? { hanja: hanja.trim() } : {}),
      meaning: meaning.trim(),
      explanation: { elementary4: explElementary4.trim(), middle1: explMiddle1.trim() },
      example: { elementary4: exampleElementary4.trim(), middle1: exampleMiddle1.trim() },
      quiz: {
        ox: { statement: oxStatement.trim(), answer: oxAnswer, explanation: oxExplanation.trim() },
        multipleChoice,
        situationChoice,
        blank,
      },
    };

    addCustomIdiom(idiom);
    setSavedMessage(`"${idiom.title}" 항목이 추가되었습니다.`);
    resetForm();
    onAdded();
  }

  return (
    <section>
      <h2>직접 입력</h2>
      <form className="add-idiom-form" onSubmit={handleSubmit}>
        <label>
          유형
          <select value={type} onChange={(e) => setType(e.target.value as IdiomType)}>
            <option value="사자성어">사자성어</option>
            <option value="속담">속담</option>
            <option value="한자">한자</option>
            <option value="한자어휘">한자어휘</option>
          </select>
        </label>

        <label>
          제목 (한자는 "아름다울 가"처럼 훈과 음, 한자어휘는 한글 독음)
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 새옹지마" />
        </label>
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={fillFromDictionary}>
            사전에서 뜻/한자 불러오기
          </button>
        </div>

        {type === '한자' && (
          <label>
            한자 (한 글자)
            <input value={hanja} onChange={(e) => setHanja(e.target.value)} placeholder="예: 佳" />
          </label>
        )}

        {(type === '사자성어' || type === '한자어휘') && (
          <>
            <label>
              한자
              <input value={hanja} onChange={(e) => setHanja(e.target.value)} placeholder="예: 塞翁之馬" />
            </label>
            <fieldset className="form-fieldset">
              <legend>한자 풀이</legend>
              {characters.map((c, i) => (
                <div key={i} className="choice-row">
                  <input
                    value={c.hanja}
                    onChange={(e) => updateCharacter(i, 'hanja', e.target.value)}
                    placeholder="한자"
                    style={{ maxWidth: '4rem' }}
                  />
                  <input
                    value={c.meaning}
                    onChange={(e) => updateCharacter(i, 'meaning', e.target.value)}
                    placeholder="의미"
                  />
                  {characters.length > 1 && (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => setCharacters((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      삭제
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setCharacters((prev) => [...prev, { hanja: '', meaning: '' }])}
              >
                한자 추가
              </button>
            </fieldset>
          </>
        )}

        <label>
          뜻
          <input value={meaning} onChange={(e) => setMeaning(e.target.value)} />
        </label>

        <fieldset className="form-fieldset">
          <legend>학년별 쉬운 설명</legend>
          <label>
            초4용
            <textarea value={explElementary4} onChange={(e) => setExplElementary4(e.target.value)} rows={2} />
          </label>
          <label>
            중1용
            <textarea value={explMiddle1} onChange={(e) => setExplMiddle1(e.target.value)} rows={2} />
          </label>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>학년별 예문</legend>
          <label>
            초4용
            <textarea value={exampleElementary4} onChange={(e) => setExampleElementary4(e.target.value)} rows={2} />
          </label>
          <label>
            중1용
            <textarea value={exampleMiddle1} onChange={(e) => setExampleMiddle1(e.target.value)} rows={2} />
          </label>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>O/X 문제</legend>
          <label>
            문장
            <input value={oxStatement} onChange={(e) => setOxStatement(e.target.value)} />
          </label>
          <label className="choice-row">
            <input type="radio" name="ox-answer" checked={oxAnswer} onChange={() => setOxAnswer(true)} /> O
            <input type="radio" name="ox-answer" checked={!oxAnswer} onChange={() => setOxAnswer(false)} /> X
          </label>
          <label>
            해설
            <input value={oxExplanation} onChange={(e) => setOxExplanation(e.target.value)} />
          </label>
        </fieldset>

        <ChoiceQuizFields title="객관식 문제" value={multipleChoice} onChange={setMultipleChoice} />
        <ChoiceQuizFields title="상황 맞추기 문제" value={situationChoice} onChange={setSituationChoice} />
        <ChoiceQuizFields title="빈칸 채우기 문제" value={blank} onChange={setBlank} />

        {error && <p className="form-error">{error}</p>}
        {savedMessage && <p className="form-success">{savedMessage}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary">
            추가하기
          </button>
        </div>
      </form>
    </section>
  );
}

function DailyCountRow({ studentId, label }: { studentId: StudentId; label: string }) {
  const types = ALL_CONTENT_TYPES;
  const current = getDailyCount(studentId);
  const isOverridden = getDailyCountOverride(studentId) !== null;
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(types.map((t) => [t, current[t] ?? 0])),
  );
  const [message, setMessage] = useState<string | null>(null);

  const clamp = (n: number) => Math.min(10, Math.max(0, Math.floor(Number.isFinite(n) ? n : 0)));

  function handleSave() {
    const next: DailyCount = {};
    types.forEach((t) => {
      next[t] = clamp(counts[t]);
    });
    if (types.every((t) => next[t] === 0)) {
      setMessage('한 가지 이상은 1개 이상이어야 합니다.');
      return;
    }
    setDailyCountOverride(studentId, next);
    setCounts(Object.fromEntries(types.map((t) => [t, next[t] ?? 0])));
    setMessage(`저장됨: ${types.map((t) => `${t} ${next[t]}개`).join(' / ')}`);
  }

  function handleReset() {
    clearDailyCountOverride(studentId);
    const fallback = getDailyCount(studentId);
    setCounts(Object.fromEntries(types.map((t) => [t, fallback[t] ?? 0])));
    setMessage('기본값으로 되돌렸습니다.');
  }

  return (
    <div className="choice-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <strong style={{ minWidth: '4rem' }}>{label}</strong>
      {types.map((t) => (
        <label key={t} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 400 }}>
          {t}
          <input
            type="number"
            min={0}
            max={10}
            value={counts[t]}
            onChange={(e) => setCounts({ ...counts, [t]: Number(e.target.value) })}
            style={{ width: '4rem' }}
          />
          개
        </label>
      ))}
      <button type="button" className="btn-secondary" onClick={handleSave}>
        저장
      </button>
      {isOverridden && (
        <button type="button" className="btn-link" onClick={handleReset}>
          기본값으로 초기화
        </button>
      )}
      {message && <span className="form-success">{message}</span>}
    </div>
  );
}

function DailyCountSection({ students }: { students: { id: StudentId; label: string }[] }) {
  return (
    <section className="form-fieldset">
      <h2>학습자별 하루 학습 조합</h2>
      <p className="notice">
        학생마다 하루에 학습할 유형과 개수를 고를 수 있습니다. 개수가 1 이상인 유형만 학습에 포함되고, 0으로 두면
        그 유형은 빠집니다. 예: 속담 1 + 사자성어 1. 조합을 바꾸면 일차 구성이 다시 계산됩니다.
      </p>
      {students.map((s) => (
        <DailyCountRow key={s.id} studentId={s.id} label={s.label} />
      ))}
    </section>
  );
}

function StudentManageSection({ onChanged }: { onChanged: () => void }) {
  const [label, setLabel] = useState('');
  const [customStudents, setCustomStudents] = useState(() => getCustomStudents());
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    setCustomStudents(getCustomStudents());
    onChanged();
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('학습자 이름을 입력해주세요.');
      setMessage(null);
      return;
    }
    if (getAllStudents().some((s) => s.label === trimmed)) {
      setError(`"${trimmed}"은(는) 이미 등록된 학습자입니다.`);
      setMessage(null);
      return;
    }
    addCustomStudent(trimmed);
    setLabel('');
    setError(null);
    setMessage(`"${trimmed}" 학습자를 추가했습니다.`);
    refresh();
  }

  function handleRemove(id: string, studentLabel: string) {
    if (!window.confirm(`"${studentLabel}" 학습자를 삭제할까요? 학습 기록도 함께 삭제됩니다.`)) return;
    removeCustomStudent(id);
    resetProgress(id);
    setMessage(`"${studentLabel}" 학습자를 삭제했습니다.`);
    refresh();
  }

  return (
    <section className="form-fieldset">
      <h2>학습자 관리</h2>
      <p className="notice">새 학습자를 추가하면 학습자 선택 화면에 바로 나타납니다.</p>
      <form className="add-idiom-form" onSubmit={handleAdd}>
        <label>
          학습자 이름
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="예: 민준" />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn-primary">
            학습자 추가
          </button>
        </div>
      </form>
      {error && <p className="form-error">{error}</p>}
      {message && <p className="form-success">{message}</p>}

      {customStudents.length > 0 && (
        <ul className="custom-idiom-list">
          {customStudents.map((s) => (
            <li key={s.id}>
              <span>{s.label}</span>
              <button type="button" className="btn-link" onClick={() => handleRemove(s.id, s.label)}>
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Admin() {
  const [customList, setCustomList] = useState(() => getCustomIdioms());
  const [students, setStudents] = useState(() => getAllStudents());

  function refresh() {
    setCustomList(getCustomIdioms());
  }

  function handleRemove(id: string) {
    removeCustomIdiom(id);
    refresh();
  }

  return (
    <div className="page admin-page">
      <h1>관리자 모드</h1>
      <p className="notice">
        PIN으로 보호되는 관리자 페이지입니다. 여기서 추가한 콘텐츠는 기본 콘텐츠 뒤에 이어져
        학습 순환에 자동으로 포함됩니다.
      </p>

      <StudentManageSection onChanged={() => setStudents(getAllStudents())} />
      <DailyCountSection students={students} />
      <BulkGenerateSection onGenerated={refresh} />
      <ManualAddSection onAdded={refresh} />

      <h2>현재 추가된 콘텐츠 ({customList.length})</h2>
      {customList.length === 0 ? (
        <p className="notice">아직 추가한 콘텐츠가 없습니다.</p>
      ) : (
        <ul className="custom-idiom-list">
          {customList.map((i) => (
            <li key={i.id}>
              <span>
                [{i.type}] {i.title}
              </span>
              <button type="button" className="btn-link" onClick={() => handleRemove(i.id)}>
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
