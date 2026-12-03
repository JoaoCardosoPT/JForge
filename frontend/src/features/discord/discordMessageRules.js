export const MAX_CHANNEL_ID_LENGTH = 20;
export const MAX_MESSAGE_LENGTH = 2000;
export const CHANNEL_ID_PATTERN = `[0-9]{1,${MAX_CHANNEL_ID_LENGTH}}`;

const channelIdPattern = new RegExp(`^${CHANNEL_ID_PATTERN}$`);

export function validateDiscordMessage({ channelId, content }) {
  const errors = {};
  if (typeof channelId !== 'string' || !channelIdPattern.test(channelId)) {
    errors.channelId = 'Enter a channel ID containing 1–20 digits.';
  }
  if (!content.trim()) {
    errors.content = 'Enter a message containing more than whitespace.';
  } else if (Array.from(content).length > MAX_MESSAGE_LENGTH) {
    errors.content = 'Use 2,000 characters or fewer.';
  }
  return errors;
}
