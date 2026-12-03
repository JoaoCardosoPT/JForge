import { useState } from 'react';
import DiscordMessageFields from './DiscordMessageFields';
import { sendMessage } from './sendMessage';
import './DiscordMessageForm.css';

export default function DiscordMessageForm() {
  const [channelId, setChannelId] = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');

  function changeField({ target }) {
    if (target.name === 'channelId') setChannelId(target.value.trim());
    else setContent(target.value);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending || !content.trim()) return;

    setSending(true);
    setFeedback('');

    try {
      const messageId = await sendMessage(channelId, content);
      setFeedback(`Message sent. ID: ${messageId}`);
      setContent('');
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="discord-form" onSubmit={handleSubmit}>
      <h2>Send Messages to Discord</h2>

      <DiscordMessageFields channelLabel="ID do canal" contentLabel="Message"
        channelId={channelId} content={content} onChange={changeField} disabled={sending} limitInput />

      <button disabled={sending || !channelId || !content.trim()}>
        {sending ? 'Sending...' : 'Send Message'}
      </button>

      <p role="status">{feedback}</p>
    </form>
  );
}
