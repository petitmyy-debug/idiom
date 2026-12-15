import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

const ADMIN_PIN = '1004';
const UNLOCK_KEY = 'idiom-app:adminUnlocked';

export default function AdminGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => window.sessionStorage.getItem(UNLOCK_KEY) === '1');
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (unlocked) return <>{children}</>;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pin === ADMIN_PIN) {
      window.sessionStorage.setItem(UNLOCK_KEY, '1');
      setUnlocked(true);
    } else {
      setError(true);
      setPin('');
    }
  }

  return (
    <div className="page center">
      <h1>관리자 모드</h1>
      <p className="subtitle">PIN 번호를 입력해 주세요.</p>
      <form className="add-idiom-form" onSubmit={handleSubmit} style={{ maxWidth: '16rem' }}>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setError(false);
          }}
          aria-label="PIN"
        />
        {error && <p className="form-error">PIN이 맞지 않아요.</p>}
        <div className="form-actions">
          <button type="submit" className="btn-primary">
            확인
          </button>
        </div>
      </form>
      <Link to="/" className="btn-link">
        처음으로
      </Link>
    </div>
  );
}
