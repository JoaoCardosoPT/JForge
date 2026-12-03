export async function sendMessage(channelId, content) {
  const response = await fetch(`/api/discord/channels/${encodeURIComponent(channelId)}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Message request failed (HTTP ${response.status}).`);
  }
  if (typeof data?.messageId !== 'string' || !data.messageId) {
    throw new Error('The API did not return a message ID.');
  }
  return data.messageId;
}
