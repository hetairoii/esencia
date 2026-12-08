import { useId, useMemo, useState } from 'react';

import { CITIES, canonicalCity, isSupportedCity, fold } from '../../utils/cities';

export function CityPicker({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const generatedId = useId();
  const results = useMemo(() => CITIES.filter(city => fold(city).includes(fold(value))).slice(0, 8), [value]);
  const valid = !value || isSupportedCity(value);
  const choose = (city: string) => { onChange(city); setOpen(false); setActive(0); };
  return <div className="city-picker">
    <div className={`city-input-wrap ${!valid ? 'city-invalid' : ''}`}>
      <span className="city-glyph" aria-hidden="true">⌕</span>
      <input id={id} className="field-input city-input" autoComplete="off" role="combobox"
        aria-expanded={open} aria-controls={generatedId} aria-autocomplete="list"
        aria-invalid={!valid} placeholder="Busca tu ciudad (ej. Caracas)"
        value={value} onChange={e => { onChange(e.target.value); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(i => Math.min(i + 1, results.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
          if (e.key === 'Enter' && open && results[active]) { e.preventDefault(); choose(results[active]); }
          if (e.key === 'Escape') setOpen(false);
        }}
        onBlur={() => { window.setTimeout(() => setOpen(false), 125); const canonical = canonicalCity(value); if (canonical) onChange(canonical); }}
      />
      {valid && value && <span className="city-ok" aria-hidden="true">✓</span>}
    </div>
    {open && results.length > 0 && <div className="city-options" id={generatedId} role="listbox" aria-label="Ciudades disponibles">
      {results.map((city, index) =>
        <button type="button" role="option" aria-selected={active === index}
          className={`city-option ${active === index ? 'city-option-active' : ''}`} key={city}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(city)}>
          <span aria-hidden="true" className="city-place">⌖</span>{city}{canonicalCity(value) === city && <span aria-hidden="true" className="city-ok">✓</span>}</button>)}
    </div>}
    {!valid && <p className="city-hint city-hint-error">Selecciona una de las ciudades sugeridas. No se aceptan textos libres.</p>}
    {valid && <p className="city-hint">Escribe para filtrar y elige una ciudad. Guardamos siempre un nombre único.</p>}
  </div>;
}
