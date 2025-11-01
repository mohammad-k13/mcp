import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CreateMessageRequestSchema, CreateMessageResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { writeFile } from "node:fs/promises";
import z from "zod";

const server = new McpServer({
      name: "Test",
      version: "1.0.0",
      title: "Test",
});

server.resource(
      "users",
      "users://all",
      { description: "Get all users data form the database", title: "Users", mimeType: "application/json" },
      async (uri) => {
            const users = await import("./data/users.json", { with: { type: "json" } }).then((m) => m.default);

            return { contents: [{ uri: uri.href, text: JSON.stringify(users), mimeType: "application/json" }] };
      }
);

server.resource(
      "user-details",
      new ResourceTemplate("users://{userId}/profile", { list: undefined }),
      {
            description: "Get all users data with the Id form the database",
            title: "Users Details",
            mimeType: "application/json",
      },
      async (uri, { userId }) => {
            const users = await import("./data/users.json", { with: { type: "json" } }).then((m) => m.default);

            return {
                  contents: [
                        {
                              uri: uri.href,
                              text: JSON.stringify(users.filter((u) => u.id === parseInt(userId as string))),
                              mimeType: "application/json",
                        },
                  ],
            };
      }
);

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

server.tool(
      "create-random-user",
      "Create a new user in the database",
      {},
      {
            title: "Create Randowm User",
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: false,
            openWorldHint: true,
      },
      async () => {
            const result = await server.server.request(
                  {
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
                  },
                  CreateMessageResultSchema
            );
            console.log("result", result);

            if (result.content.type !== "text") {
                  return {
                        content: [{ type: "text", text: "Faild to generate user data" }],
                  };
            }

            try {
                  const fakeData = JSON.parse(
                        result.content.text
                              .trim()
                              .replace(/^```json/, "")
                              .replace(/^```$/, "")
                              .trim()
                  );

                  const id = await createUser(fakeData);
                  return {
                        content: [{ type: "text", text: `User ${id} was created` }],
                  };
            } catch (err) {
                  console.log("error", err);
                  return {
                        content: [{ type: "text", text: "Faild to generate user data" }],
                  };
            }
      }
);

server.prompt(
      "Generate fake user",
      "Generate fake user base on name that provider",
      { name: z.string() },
      ({ name }) => ({
            messages: [
                  {
                        role: "user",
                        content: {
                              type: "text",
                              text: `Generated a fake user with the name ${name}. The user should have a realist eamil address and phone number`,
                        },
                  },
            ],
      })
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
