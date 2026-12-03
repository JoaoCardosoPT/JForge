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

export const previewServers = [
  {
    id: 'demo-community', name: 'JFORGE Community',
    channelId: [['general', '# general'], ['announcements', '# announcements']],
    threadId: [['introductions', 'Introductions']], memberId: [['alex', 'Alex']],
    roleId: [['contributor', 'Contributor'], ['moderator', 'Moderator']],
  },
  {
    id: 'demo-workspace', name: 'Team workspace',
    channelId: [['team-chat', '# team-chat'], ['releases', '# releases']],
    threadId: [['release-notes', 'Release notes']], memberId: [['sam', 'Sam']],
    roleId: [['maintainer', 'Maintainer'], ['reviewer', 'Reviewer']],
  },
];

export function getAction(id) {
  return discordActions.find((action) => action.id === id);
}

export function previewConfig(action, source = {}) {
  const server = previewServers.find(({ id }) => id === source.serverId) ?? previewServers[0];
  const config = { action: action?.id ?? 'new_message', serverId: server.id };
  const defaults = { content: 'Hello from JFORGE! 👋', messageId: '100000000000000001', limit: '10', emoji: '👋', threadName: 'Discussion' };
  for (const field of action?.fields ?? ['channelId']) {
    const choices = server[field];
    config[field] = choices
      ? (choices.find(([id]) => id === source[field]) ?? choices[0])[0]
      : defaults[field];
  }
  return config;
}
