import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function ThemeToggle() {
  const { preference, resolvedTheme, cycleTheme } = useTheme();

  const label =
    preference === 'system'
      ? `Theme: System (${resolvedTheme === 'dark' ? 'Dark' : 'Light'})`
      : preference === 'dark'
        ? 'Theme: Dark'
        : 'Theme: Light';

  const Icon = preference === 'system' ? Monitor : preference === 'dark' ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className="theme-toggle-btn"
      aria-label={`${label}. Click to change theme.`}
      title={label}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{preference === 'system' ? 'Auto' : preference === 'dark' ? 'Dark' : 'Light'}</span>
    </button>
  );
}
