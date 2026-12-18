import { createRoute } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { Chevron } from '../components/Chevron';
import { Screen } from '../components/Screen';
import { showChoices } from '../dialogs';
import {
  DARK_STYLES,
  DARK_STYLE_LABELS,
  setDarkStyle,
  setThemeMode,
  THEME_LABELS,
  THEME_MODES,
  useDarkStyle,
  useResolvedDark,
  useThemeMode,
  type DarkStyle,
  type ThemeMode,
} from '../theme';
import { Route as rootRoute } from './__root';

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  // A page of its own on a phone: pushed over the tabs, so back returns to the page it was opened from.
  native: { title: 'Settings' },
  component: Settings,
});

function Settings() {
  const mode = useThemeMode();
  const darkStyle = useDarkStyle();
  const dark = useResolvedDark();
  return (
    <Screen>
      <h2 className="group-title">Appearance</h2>
      <div className="panel">
        <Field
          label="Theme"
          value={mode}
          options={THEME_MODES.map((option) => ({ value: option, label: THEME_LABELS[option] }))}
          onChange={(value) => setThemeMode(value as ThemeMode)}
        />
        <div className="divider" />
        {/* Black is a way of being dark, so it can only be chosen while the app is dark. */}
        <Field
          label="Dark mode"
          value={darkStyle}
          options={DARK_STYLES.map((option) => ({ value: option, label: DARK_STYLE_LABELS[option] }))}
          disabled={!dark}
          onChange={(value) => setDarkStyle(value as DarkStyle)}
        />
      </div>
    </Screen>
  );
}

interface FieldProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

/** A setting's current value, whose choices open at the value itself, as a toolbar's menu opens at its button. */
function Field({ label, value, options, onChange, disabled }: FieldProps) {
  const valueRef = useRef<any>(null);
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);
  const choose = () => {
    if (disabled) return;
    const selected = Math.max(
      options.findIndex((option) => option.value === value),
      0,
    );
    const anchor = valueRef.current?.nativeViewProtected ?? valueRef.current?.nativeView;
    const shown = showChoices(
      label,
      options.map((option) => option.label),
      selected,
      (index) => onChange(options[index].value),
      anchor,
    );
    // A browser has no platform menu, so the choices open over the page there instead.
    if (!shown) setOpen(true);
  };
  return (
    <>
      <div className={disabled ? 'field field-disabled' : 'field'} onClick={choose}>
        <span className="field-label">{label}</span>
        <div ref={valueRef} className="field-value">
          <span className="field-text">{current?.label}</span>
          <Chevron />
        </div>
      </div>
      {open && (
        <div className="menu-backdrop" onClick={() => setOpen(false)}>
          <div className="menu" onClick={(event) => event.stopPropagation?.()}>
            <p className="menu-title">{label}</p>
            {options.map((option) => {
              const active = option.value === value;
              return (
                <div
                  key={option.value}
                  className={active ? 'menu-option menu-option-active' : 'menu-option'}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <span className={active ? 'option-label option-label-active' : 'option-label'}>{option.label}</span>
                  <span className="option-check">{active ? '✓' : ''}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
