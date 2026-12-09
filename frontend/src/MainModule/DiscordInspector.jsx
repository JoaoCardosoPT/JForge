import { useEffect, useState } from 'react';
import { CHANNEL_ID_PATTERN, MAX_MESSAGE_LENGTH } from '../features/discord/discordMessageRules';
import { getAction } from './discordIntegration';
import DiscordActionIcon from './DiscordActionIcon';
import WorkflowIcon from './WorkflowIcon';

const labels = {
  channelId: 'Channel', content: 'Message content', messageId: 'Message ID', limit: 'Message limit',
  emoji: 'Emoji', threadName: 'Thread name', threadId: 'Thread', memberId: 'Member', roleId: 'Role',
};

function useDiscordOptions(url) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || `Discord request failed (HTTP ${response.status}).`);
        }
        if (!Array.isArray(data)) throw new Error('The API did not return a Discord resource list.');
        if (!controller.signal.aborted) {
          setResult({ url, options: data.map(({ id, name }) => [id, name]) });
        }
      } catch (error) {
        if (!controller.signal.aborted) setResult({ url, error: error.message, options: [] });
      }
    }
    load();
    return () => controller.abort();
  }, [url]);

  if (!url) return { idle: true, options: [] };
  return result?.url === url ? result : { loading: true, options: [] };
}

function ResourceSelect({ field, label, value, resources, placeholder, onChange }) {
  const { options, idle, loading, error } = resources;
  const selected = options.some(([id]) => id === value) ? value : '';
  return <label>{label}
    <span className="inspector-select">
      <select name={field} value={selected} onChange={onChange} required>
        <option value="" disabled>{placeholder}</option>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select><WorkflowIcon name="down" size={14} />
    </span>
    {loading && <small role="status">Loading {label.toLowerCase()}s…</small>}
    {error && <small role="alert">{error}</small>}
    {!idle && !loading && !error && !options.length
      && <small role="status">No {label.toLowerCase()}s available.</small>}
    {!loading && !error && value && !selected && options.length > 0
      && <small role="status">Choose an available {label.toLowerCase()} to replace the saved selection.</small>}
  </label>;
}

function ActionField({ field, value, onChange }) {
  const props = { name: field, value: value ?? '', onChange, required: true };
  let control;
  if (field === 'content') {
    control = <textarea {...props} rows={4} maxLength={MAX_MESSAGE_LENGTH} />;
  } else if (field === 'limit') {
    control = <input {...props} type="number" step="1" min="1" max="100" />;
  } else if (['messageId', 'threadId', 'memberId', 'roleId'].includes(field)) {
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
  const fields = action?.fields ?? ['channelId'];
  const servers = useDiscordOptions('/api/discord/servers');
  const hasServer = servers.options.some(([id]) => id === config.serverId);
  const channelUrl = hasServer && fields.includes('channelId')
    ? `/api/discord/servers/${encodeURIComponent(config.serverId)}/channels`
    : null;
  const channels = useDiscordOptions(channelUrl);

  function changeField({ target }) {
    setPreview(null);
    target.setCustomValidity('');
    if (target.name === 'serverId') {
      const next = { ...config, serverId: target.value };
      for (const field of ['channelId', 'threadId', 'memberId', 'roleId']) {
        if (fields.includes(field)) next[field] = '';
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
            <ResourceSelect field="serverId" label="Server" value={config.serverId}
              resources={servers} placeholder="Select a server" onChange={changeField} />
            {fields.map((field) => field === 'channelId'
              ? <ResourceSelect key={field} field={field} label="Channel" value={config.channelId}
                  resources={channels} placeholder={hasServer ? 'Select a channel' : 'Select a server first'}
                  onChange={changeField} />
              : <ActionField key={field} field={field} value={config[field]} onChange={changeField} />)}
          </div>
          {action && <button type="submit" className="editor-button preview-test">
            <WorkflowIcon name="play" size={15} />Test action
          </button>}
        </form>
        <p className="preview-note">{action ? 'Test action validates and previews the payload locally.' : 'Use the + on this event to add a Discord action.'}</p>
        {preview && <section className="action-preview" aria-label="Test result">
          <h3><span aria-hidden="true">✓</span> Action preview</h3>
          <p role="status">Validated locally · 1 action</p>
          <pre>{preview}</pre>
        </section>}
      </div>
    </aside>
  );
}
