export const listChannelsSchema = {
	params: {
		type: "object",
		required: ["serverId"],
		properties: {
			serverId: {
				type: "string",
				pattern: "^[0-9]{1,20}$",
			},
		},
	},
};

export const sendMessageSchema = {
	params: {
		type: "object",
		required: ["channelId"],
		properties: {
			channelId: {
				type: "string",
				pattern: "^[0-9]{1,20}$",
			},
		},
	},
	body: {
		type: "object",
		required: ["content"],
		properties: {
			content: {
				type: "string",
				minLength: 1,
				maxLength: 2000,
				pattern: "\\S",
			},
		},
	},
};

export const fetchMessageSchema = {
	params: {
		type: "object",
		required: ["channelId", "messageId"],
		properties: {
			channelId: {
				type: "string",
				pattern: "^[0-9]{1,20}$",
			},
			messageId: {
				type: "string",
				pattern: "^[0-9]{1,20}$",
			},
		},
	},
};

export const listMessagesSchema = {
    params: sendMessageSchema.params,
    querystring: {
        type: "object",
        properties: {
            limit: { type: "integer", minimum: 1, maximum: 100, default: 50 },
            before: fetchMessageSchema.params.properties.messageId,
        },
    },
};
