import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { writeFile } from "node:fs/promises";
import z from "zod";

const server = new McpServer({
      name: "Test",
      version: "1.0.0",
      title: "Test",
});


server.tool(
      "create-user",
      "Create a new user in the databas",
      {
            name: z.string(),
            email: z.string(),
            address: z.string(),
            phone: z.string(),
      },
      {
            title: "Create User",
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: false,
            openWorldHint: true,
      },
      async (params, extraData) => {
            try {
                  const id = await createUser(params);
                  return {
                        content: [{ type: "text", text: `User ${id} created successfully` }],
                  };
            } catch (err) {
                  return {
                        content: [{ type: "text", text: "Faild to save user" }],
                  };
            }
      }
);

async function createUser(params: { name: string; email: string; address: string; phone: string }) {
      const users = await import("./data/users.json", { with: { type: "json" } }).then((m) => m.default);
      const id = users.length + 1;
      users.push({ id, ...params });

      await writeFile("./src/data/users.json", JSON.stringify(users, null, 2));
      return id;
}

async function main() {
      const transport = new StdioServerTransport();
      await server.connect(transport);
}

main();
