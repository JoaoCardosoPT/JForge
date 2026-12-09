export const discordIntegration = {
  name: 'Discord',
  dragType: 'application/x-jforge-discord',
};

export const discordActions = [
  { id: 'send_message', label: 'Send message', group: 'Messages', icon: 'message', fields: ['channelId', 'content'] },
  { id: 'edit_message', label: 'Edit message', group: 'Messages', icon: 'message', fields: ['channelId', 'messageId', 'content'] },
  { id: 'fetch_message', label: 'Fetch message', group: 'Messages', icon: 'message', fields: ['channelId', 'messageId'] },
  { id: 'list_messages', label: 'List messages', group: 'Messages', icon: 'message', fields: ['channelId', 'limit'] },
  { id: 'add_reaction', label: 'Add reaction', group: 'Messages', icon: 'reaction', fields: ['channelId', 'messageId', 'emoji'] },
  { id: 'create_thread', label: 'Create thread', group: 'Threads', icon: 'thread', fields: ['channelId', 'threadName'] },
  { id: 'archive_thread', label: 'Archive thread', group: 'Threads', icon: 'archive', fields: ['threadId'] },
  { id: 'add_member_role', label: 'Add member role', group: 'Members', icon: 'member-add', fields: ['memberId', 'roleId'] },
  { id: 'remove_member_role', label: 'Remove member role', group: 'Members', icon: 'member-remove', fields: ['memberId', 'roleId'] },
];

export function getAction(id) {
  return discordActions.find((action) => action.id === id);
}

const discordIdPattern = /^[0-9]{1,20}$/;

export function createDiscordConfig(action, source = {}) {
  const hasServer = discordIdPattern.test(source.serverId ?? '');
  const config = {
    action: action?.id ?? 'new_message',
    serverId: hasServer ? source.serverId : '',
  };
  const defaults = { content: 'Hello from JFORGE!', limit: '10', emoji: '👋', threadName: 'Discussion' };
  for (const field of action?.fields ?? ['channelId']) {
    config[field] = field === 'channelId' && hasServer && discordIdPattern.test(source.channelId ?? '')
      ? source.channelId
      : defaults[field] ?? '';
  }
  return config;
}
