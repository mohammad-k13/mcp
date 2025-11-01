"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const promises_1 = require("node:fs/promises");
const zod_1 = __importDefault(require("zod"));
const server = new mcp_js_1.McpServer({
    name: "Test",
    version: "1.0.0",
    title: "Test",
});
server.resource("users", "fi");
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
