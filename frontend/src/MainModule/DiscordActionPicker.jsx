import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { discordActions } from './discordIntegration';
import DiscordActionIcon from './DiscordActionIcon';
import WorkflowIcon from './WorkflowIcon';

export default function DiscordActionPicker({ anchor, view, position, onClose, onChoose }) {
  const [query, setQuery] = useState('');
  const panelRef = useRef(null);
  const searchRef = useRef(null);
  const term = query.trim().toLowerCase();
  const matches = discordActions.filter(({ label, group }) =>
    (label + ' ' + group).toLowerCase().includes(term));

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const canvas = panel.parentElement;
    function place() {
      const bounds = canvas.getBoundingClientRect();
      const button = anchor.getBoundingClientRect();
      const right = button.right - bounds.left + 12;
      const left = button.left - bounds.left - panel.offsetWidth - 12;
      const maxLeft = bounds.width - panel.offsetWidth - 10;
      panel.style.left = Math.max(10, Math.min(right > maxLeft && left >= 10 ? left : right, maxLeft)) + 'px';
      const top = button.top - bounds.top - 40;
      panel.style.top = Math.max(10, Math.min(top, bounds.height - panel.offsetHeight - 10)) + 'px';
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(canvas);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [anchor, view, position]);

  useEffect(() => { searchRef.current.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    function dismiss(event) {
      if (!panelRef.current.contains(event.target) && !anchor.contains(event.target)) onClose();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [anchor, onClose]);

  function handleKeys(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      anchor.focus({ preventScroll: true });
      return;
    }
    if (event.key === 'Enter' && event.target === searchRef.current && matches.length) {
      event.preventDefault();
      onChoose(matches[0]);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = [...panelRef.current.querySelectorAll('.picker-action')];
    if (!buttons.length) return;
    event.preventDefault();
    const index = buttons.indexOf(event.target);
    const next = event.key === 'ArrowDown' ? index + 1 : (index <= 0 ? buttons.length - 1 : index - 1);
    buttons[next % buttons.length].focus();
  }

  return (
    <div id="discord-action-picker" className="discord-action-picker" role="dialog" aria-label="Discord actions"
      ref={panelRef} onKeyDown={handleKeys}>
      <header><WorkflowIcon name="discord" size={23} /><h2>Discord actions</h2>
        <button type="button" className="picker-close" aria-label="Close Discord actions"
          onClick={() => { onClose(); anchor.focus({ preventScroll: true }); }}>×</button>
      </header>
      <label className="picker-search"><WorkflowIcon name="search" size={15} />
        <input type="search" ref={searchRef} aria-label="Search Discord actions" placeholder="Search Discord actions…"
          value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="picker-list">
        {['Messages', 'Threads', 'Members'].map((group) => {
          const items = matches.filter((action) => action.group === group);
          return items.length > 0 && <section key={group} aria-label={group}>
            <h3>{group}</h3>
            {items.map((action) => <button key={action.id} type="button" className="picker-action" onClick={() => onChoose(action)}>
              <DiscordActionIcon name={action.icon} />{action.label}
            </button>)}
          </section>;
        })}
        {!matches.length && <p role="status">No matching actions.</p>}
      </div>
    </div>
  );
}
