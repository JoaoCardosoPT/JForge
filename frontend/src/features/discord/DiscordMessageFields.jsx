import { useId } from 'react';
import { CHANNEL_ID_PATTERN, MAX_CHANNEL_ID_LENGTH, MAX_MESSAGE_LENGTH } from './discordMessageRules';

export default function DiscordMessageFields({
  channelId, content, onChange, errors = {}, disabled = false, limitInput = false,
  channelLabel = 'Channel ID', contentLabel = 'Message Content',
}) {
  const id = useId();
  return (
    <>
      <div className="discord-field">
        <label htmlFor={`${id}-channel`}>{channelLabel}</label>
        <input id={`${id}-channel`} name="channelId" type="text" inputMode="numeric"
          pattern={CHANNEL_ID_PATTERN} maxLength={limitInput ? MAX_CHANNEL_ID_LENGTH : undefined}
          required disabled={disabled} value={channelId} onChange={onChange}
          aria-invalid={Boolean(errors.channelId)} aria-describedby={errors.channelId ? `${id}-channel-error` : undefined} />
        {errors.channelId && <small id={`${id}-channel-error`}>{errors.channelId}</small>}
      </div>
      <div className="discord-field">
        <label htmlFor={`${id}-message`}>{contentLabel}</label>
        <textarea id={`${id}-message`} name="content" rows={4}
          maxLength={limitInput ? MAX_MESSAGE_LENGTH : undefined}
          required disabled={disabled} value={content} onChange={onChange}
          aria-invalid={Boolean(errors.content)} aria-describedby={errors.content ? `${id}-message-error` : undefined} />
        {errors.content && <small id={`${id}-message-error`}>{errors.content}</small>}
      </div>
    </>
  );
}
