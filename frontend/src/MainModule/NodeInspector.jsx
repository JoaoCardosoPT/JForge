import { useState } from 'react';
import DiscordMessageFields from '../features/discord/DiscordMessageFields';
import { validateDiscordMessage } from '../features/discord/discordMessageRules';
import WorkflowIcon from './WorkflowIcon';
import DiscordInspector from './DiscordInspector';

export default function NodeInspector({ node, onSave }) {
  const [pending, setPending] = useState({});
  const [view, setView] = useState('settings');

  if (!node) {
    return (
      <aside className="node-inspector" aria-label="Node settings">
        <p className="inspector-empty">Add or select a node to see its settings.</p>
      </aside>
    );
  }

  if (node.kind === 'event' || node.kind === 'action') {
    return <DiscordInspector key={node.id} node={node} onSave={onSave} />;
  }

  const config = { ...node.config, ...pending[node.id] };

  function changeField({ target: { name, value } }) {
    setPending((current) => ({
      ...current, [node.id]: { ...current[node.id], [name]: value },
    }));
  }

  function save() {
    onSave(node.id, config);
    setPending((current) => {
      const next = { ...current };
      delete next[node.id];
      return next;
    });
  }

  return (
    <aside className="node-inspector" aria-label="Selected node configuration">
      <div className="inspector-tabs" role="group" aria-label="Inspector view">
        <button type="button" aria-pressed={view === 'settings'} onClick={() => setView('settings')}>Settings</button>
        <button type="button" aria-pressed={view === 'details'} onClick={() => setView('details')}>Details</button>
      </div>
      <header className="inspector-heading">
        <WorkflowIcon name="discord" size={40} />
        <div>
          <h2>{node.name}</h2>
          <p>Send a message to a Discord channel.</p>
        </div>
      </header>
      {view === 'details' ? (
        <dl className="inspector-scroll inspector-details">
          <dt>Action</dt><dd>{node.config.action}</dd>
          <dt>Channel ID</dt><dd>{node.config.channelId || 'No channel saved'}</dd>
        </dl>
      ) : (
        <NodeSettings key={node.id} config={config} saved={node.config} onChange={changeField} onSave={save} />
      )}
    </aside>
  );
}

function NodeSettings({ config, saved, onChange, onSave }) {
  const [status, setStatus] = useState('idle');
  const errors = status === 'invalid' ? validateDiscordMessage(config) : {};
  const dirty = config.channelId !== saved.channelId || config.content !== saved.content;

  function submit(event) {
    event.preventDefault();
    const firstInvalid = Object.keys(validateDiscordMessage(config))[0];
    if (firstInvalid) {
      setStatus('invalid');
      event.currentTarget.elements.namedItem(firstInvalid).focus();
      return;
    }
    onSave();
    setStatus('saved');
  }

  return (
    <form className="inspector-form" noValidate onSubmit={submit}>
      <div className="inspector-scroll">
        <div className="inspector-fields">
          <label>
            Action
            <span className="inspector-select">
              <select disabled><option>{config.action}</option></select>
              <WorkflowIcon name="down" size={16} />
            </span>
          </label>
          <label>
            Connection
            <span className="inspector-select">
              <select disabled><option>Server-managed bot</option></select>
              <WorkflowIcon name="down" size={16} />
            </span>
          </label>
          <DiscordMessageFields channelId={config.channelId} content={config.content} errors={errors} onChange={onChange} />
        </div>
        <button type="button" className="inspector-advanced" aria-expanded="false" disabled>
          <WorkflowIcon name="right" size={16} />Advanced
        </button>
      </div>
      <footer className="inspector-footer">
        <span role="status">{dirty ? 'Unsaved changes' : status === 'saved' && 'Saved to draft.'}</span>
        <button type="submit" className="editor-button primary">Save</button>
      </footer>
    </form>
  );
}
