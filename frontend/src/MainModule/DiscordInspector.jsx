import { useState } from 'react';
import { CHANNEL_ID_PATTERN, MAX_MESSAGE_LENGTH } from '../features/discord/discordMessageRules';
import { getAction, previewConfig, previewServers } from './discordIntegration';
import DiscordActionIcon from './DiscordActionIcon';
import WorkflowIcon from './WorkflowIcon';

const labels = {
  channelId: 'Channel', content: 'Message content', messageId: 'Message ID', limit: 'Message limit',
  emoji: 'Emoji', threadName: 'Thread name', threadId: 'Thread', memberId: 'Member', roleId: 'Role',
};

function PreviewField({ field, value, options, onChange }) {
  const props = { name: field, value, onChange, required: true };
  let control;
  if (options) {
    control = <span className="inspector-select"><select {...props}>
      {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select><WorkflowIcon name="down" size={14} /></span>;
  } else if (field === 'content') {
    control = <textarea {...props} rows={4} maxLength={MAX_MESSAGE_LENGTH} />;
  } else if (field === 'limit') {
    control = <input {...props} type="number" step="1" min="1" max="100" />;
  } else if (field === 'messageId') {
    control = <input {...props} inputMode="numeric" pattern={CHANNEL_ID_PATTERN} title="Enter 1–20 digits" />;
  } else {
    control = <input {...props} maxLength={field === 'threadName' ? 100 : undefined} />;
  }
  return <label>{labels[field]}{control}</label>;
}

export default function DiscordInspector({ node, onSave }) {
  const [preview, setPreview] = useState(null);
  const { config } = node;
  const action = getAction(config.action);
  const server = previewServers.find(({ id }) => id === config.serverId);
  const fields = action?.fields ?? ['channelId'];

  function changeField({ target }) {
    setPreview(null);
    target.setCustomValidity('');
    if (target.name === 'serverId') {
      const defaults = previewConfig(action, { serverId: target.value });
      const next = { ...config, serverId: target.value };
      for (const field of fields) {
        if (server[field]) next[field] = defaults[field];
      }
      onSave(node.id, next);
    } else {
      onSave(node.id, { ...config, [target.name]: target.value });
    }
  }

  function testAction(event) {
    event.preventDefault();
    if (!action) return;
    for (const field of fields) {
      if (!config[field]?.trim()) {
        const control = event.currentTarget.elements.namedItem(field);
        control.setCustomValidity('Enter a value containing more than whitespace.');
        control.reportValidity();
        return;
      }
    }
    const payload = { ...config };
    if (action.id === 'list_messages') payload.limit = Number(payload.limit);
    setPreview(JSON.stringify(payload, null, 2));
  }

  return (
    <aside className="node-inspector discord-inspector" aria-label="Selected node configuration">
      <header className="inspector-heading">
        {action ? <DiscordActionIcon name={action.icon} size={30} /> : <WorkflowIcon name="discord" size={32} />}
        <div><h2>{node.name}</h2><p>Discord <span>·</span> {action ? 'Action' : 'Trigger'}</p></div>
      </header>
      <div className="inspector-scroll">
        <form onSubmit={testAction}>
          <div className="inspector-fields">
            {!action && <div className="trigger-event"><span>Event</span><strong>New message</strong></div>}
            <label>Server
              <span className="inspector-select">
                <select name="serverId" value={config.serverId} onChange={changeField}>
                  {previewServers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select><WorkflowIcon name="down" size={14} />
              </span>
            </label>
            {fields.map((field) => <PreviewField key={field} field={field} value={config[field]}
              options={server[field]} onChange={changeField} />)}
          </div>
          {action && <button type="submit" className="editor-button preview-test">
            <WorkflowIcon name="play" size={15} />Test action
          </button>}
        </form>
        <p className="preview-note">{action ? 'Local preview using sample Discord data.' : 'Use the + on this event to add a Discord action.'}</p>
        {preview && <section className="action-preview" aria-label="Test result">
          <h3><span aria-hidden="true">✓</span> Action preview</h3>
          <p role="status">Validated locally · 1 action</p>
          <pre>{preview}</pre>
        </section>}
      </div>
    </aside>
  );
}
