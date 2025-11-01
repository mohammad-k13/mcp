"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const promises_1 = require("node:fs/promises");
const zod_1 = __importDefault(require("zod"));
const server = new mcp_js_1.McpServer({
    name: "Test",
    version: "1.0.0",
    title: "Test",
});
server.resource("users", "users://all", { description: "Get all users data form the database", title: "Users", mimeType: "application/json" }, async (uri) => {
    const users = await import("./data/users.json", { with: { type: "json" } }).then((m) => m.default);
    return { contents: [{ uri: uri.href, text: JSON.stringify(users), mimeType: "application/json" }] };
});
server.resource("user-details", new mcp_js_1.ResourceTemplate("users://{userId}/profile", { list: undefined }), {
    description: "Get all users data with the Id form the database",
    title: "Users Details",
    mimeType: "application/json",
}, async (uri, { userId }) => {
    const users = await import("./data/users.json", { with: { type: "json" } }).then((m) => m.default);
    return {
        contents: [
            {
                uri: uri.href,
                text: JSON.stringify(users.filter((u) => u.id === parseInt(userId))),
                mimeType: "application/json",
            },
        ],
    };
});
server.tool("create-user", "Create a new user in the databas", {
    name: zod_1.default.string(),
    email: zod_1.default.string(),
    address: zod_1.default.string(),
    phone: zod_1.default.string(),
}, {
    title: "Create User",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
}, async (params, extraData) => {
    try {
        const id = await createUser(params);
        return {
            content: [{ type: "text", text: `User ${id} created successfully` }],
        };
    }
    catch (err) {
        return {
            content: [{ type: "text", text: "Faild to save user" }],
        };
    }
});
server.tool("create-random-user", "Create a new user in the database", {}, {
    title: "Create Randowm User",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
}, async () => {
    const result = await server.server.request({
        method: "sampling/createMessage",
        params: {
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: "Generate fake user data. The uwser should a hvae realstic name, email , addresss and phone number. Return this data as a json object with no other extra data or frammtter so it can be used with JSON.parse",
                    },
                },
            ],
            maxTokens: 1024,
        },
    }, types_js_1.CreateMessageResultSchema);
    console.log("result", result);
    if (result.content.type !== "text") {
        return {
            content: [{ type: "text", text: "Faild to generate user data" }],
        };
    }
    try {
        const fakeData = JSON.parse(result.content.text
            .trim()
            .replace(/^```json/, "")
            .replace(/^```$/, "")
            .trim());
        const id = await createUser(fakeData);
        return {
            content: [{ type: "text", text: `User ${id} was created` }],
        };
    }
    catch (err) {
        console.log("error", err);
        return {
            content: [{ type: "text", text: "Faild to generate user data" }],
        };
    }
});
server.prompt("Generate fake user", "Generate fake user base on name that provider", { name: zod_1.default.string() }, ({ name }) => ({
    messages: [
        {
            role: "user",
            content: {
                type: "text",
                text: `Generated a fake user with the name ${name}. The user should have a realist eamil address and phone number`,
            },
        },
    ],
}));
async function createUser(params) {
    const users = await import("./data/users.json", { with: { type: "json" } }).then((m) => m.default);
    const id = users.length + 1;
    users.push({ id, ...params });
    await (0, promises_1.writeFile)("./src/data/users.json", JSON.stringify(users, null, 2));
    return id;
}
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
}
main();
