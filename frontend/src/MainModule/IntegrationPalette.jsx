import { useState } from 'react';
import { discordIntegration } from './discordIntegration';
import WorkflowIcon from './WorkflowIcon';

export default function IntegrationPalette({ onAdd }) {
  const [query, setQuery] = useState('');
  const matches = discordIntegration.name.toLowerCase().includes(query.trim().toLowerCase());

  function startDrag(event) {
    event.dataTransfer.setData(discordIntegration.dragType, discordIntegration.name);
    event.dataTransfer.effectAllowed = 'copy';
  }

  return (
    <aside className="integration-palette" aria-labelledby="integrations-title">
      <h2 id="integrations-title">Integrations</h2>
      <label className="integration-search">
        <WorkflowIcon name="search" />
        <input type="search" aria-label="Search integrations" placeholder="Search..."
          value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {matches ? (
        <button type="button" className="integration-tile" draggable onDragStart={startDrag}
          aria-label="Add Discord node" onClick={() => onAdd()}>
          <WorkflowIcon name="discord" size={28} />{discordIntegration.name}
          <WorkflowIcon name="grip" size={16} />
        </button>
      ) : (
        <p className="palette-empty" role="status">No integrations found.</p>
      )}
    </aside>
  );
}
