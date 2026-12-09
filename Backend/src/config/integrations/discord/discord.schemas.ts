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
