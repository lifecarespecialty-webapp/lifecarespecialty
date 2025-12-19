import { useState, useEffect } from 'react';

export default function DarkModeTester() {
  const [isDark, setIsDark] = useState(document.body.classList.contains('dark-mode'));

  const toggleDark = () => {
    if (isDark) {
      document.body.classList.remove('dark-mode');
    } else {
      document.body.classList.add('dark-mode');
    }
    setIsDark(!isDark);
  };

  useEffect(() => {
    console.log('Initial dark mode:', document.body.classList.contains('dark-mode'));
  }, []);

  return (
    <div style={{ margin: '1em' }}>
      <button onClick={toggleDark} className="button-link">
        Toggle Dark Mode (Currently {isDark ? 'On' : 'Off'})
      </button>
    </div>
  );
}
