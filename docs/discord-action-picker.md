# Discord action picker

## Frontend plan

1. Use the integration palette to start a workflow. Dropping Discord on the canvas or activating its palette button creates a **Discord event** for a new message.
2. Draw an outgoing arrow and a **+** on each node. Open the picker beside that control, keep it inside the canvas, and support search, keyboard selection, dismissal and reduced motion.
3. Group the nine actions into Messages, Threads and Members. Selecting one creates a child node, draws its connection and opens its inspector. Its own **+** continues the workflow.
4. Save nodes, positions, parent IDs and configuration in the existing browser draft. Use sample Discord resources for the inspector. **Test action** validates the selected action and displays a local preview.

## Connecting the backend later

1. Start with **Send message**. The existing Fastify route accepts `POST /api/discord/channels/:channelId/messages` with `{ "content": "Hello!" }` and returns `{ "messageId": "…" }`. The frontend already has a `sendMessage(channelId, content)` client. Use it for an explicitly labeled live test once the inspector can select a real destination.
2. Populate the server, channel, thread, member and role fields from authenticated backend endpoints. Return IDs as strings and display names separately. Scope resource choices to the selected server and the user's authorized connection. Keep the bot token on the server.
3. Use the stable `config.action` keys defined in `frontend/src/MainModule/discordIntegration.js` to dispatch each supported action. When importing older drafts, map their `Send Message` label to `send_message` and preserve the saved channel ID and content. Validate the fields on the server. Add one handler at a time, returning its real result or structured error to the inspector. Exercise permission failures, missing resources and rate limits for each handler.
4. Add workflow execution after individual actions work. Persist the draft graph on the server, subscribe to the Discord new-message event and execute child actions using their `parentId` links. Record each step's input, output and status against a run ID. Keep preview, live single-action tests and event-triggered runs distinguishable in the UI.
