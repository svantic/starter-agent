# Svantic Starter Agent

A hello-world agent for [Svantic](https://svantic.com) — clone it, run it, and see an AI agent register on the mesh in under 5 minutes.

**Capabilities:**

| Capability | What it does |
|---|---|
| `calculate` | Basic arithmetic (add, subtract, multiply, divide) |
| `get_current_time` | Current date/time in any timezone |
| `convert_units` | Temperature, distance, and weight conversions |

No external API keys required — just your Svantic credentials.

---

## Quick Start

```bash
git clone https://github.com/svantic/starter-agent.git
cd starter-agent
npm install
```

Copy the example env file and add your credentials:

```bash
cp .env.example .env
# Edit .env → set SAVANT_CLIENT_ID and SAVANT_CLIENT_SECRET
```

Run the agent:

```bash
npm run dev
```

That's it. Your agent is live on port 4000 and registered on the Svantic mesh. Open the Svantic terminal and try:

> "What's 42 times 17?"

> "What time is it in Tokyo?"

> "Convert 100 kg to pounds"

---

## How It Works

The entire agent is in [`src/agent.ts`](src/agent.ts) — about 60 lines of real code:

```typescript
import { Agent } from '@svantic/sdk';

const agent = new Agent({
  name: 'starter-agent',
  description: 'A simple utility agent',
  port: 4000,
  mesh: {
    client_id: process.env.SAVANT_CLIENT_ID,
    client_secret: process.env.SAVANT_CLIENT_SECRET,
  },
});

agent.define_capability({
  name: 'calculate',
  description: 'Perform basic arithmetic',
  parameters: { /* JSON Schema */ },
  handler: async (args) => {
    // Your logic here
  },
});

await agent.start();
```

1. **Create** an `Agent` with a name, description, and optional mesh credentials
2. **Define capabilities** — each one becomes a tool the mesh LLM can invoke
3. **Start** — the SDK handles the HTTP server, A2A protocol, health checks, mesh registration, and telemetry

---

## Alternative: Build with Forge

Instead of writing the agent by hand, you can generate it from the included tool spec:

```bash
# Generate capability code from the spec
npx svantic forge tool --spec specs/starter.yaml --out src/generated/

# Scaffold a standalone agent from the spec
npx svantic forge agent --spec specs/starter.yaml --name starter-agent
```

See [Build with Forge](https://docs.svantic.com/build/forge) in the Svantic docs.

---

## Project Structure

```
starter-agent/
  src/
    agent.ts          ← The entire agent (~60 lines)
  specs/
    starter.yaml      ← Tool Spec for Forge generation
  tests/
    agent.test.ts     ← Unit tests
  .env.example        ← Template for credentials
  Dockerfile          ← Production container
  package.json
```

---

## Docker

```bash
docker build -t starter-agent .
docker run -p 4000:4000 --env-file .env starter-agent
```

---

## Tests

```bash
npm test
```

---

## Next Steps

- [Svantic Documentation](https://docs.svantic.com)
- [Build with Forge](https://docs.svantic.com/build/forge) — generate agents from OpenAPI specs, source code, or plain English
- [SDK Reference](https://docs.svantic.com/sdk-reference) — full API for `Agent`, `MeshConnector`, `attach()`, and more
- Real-world agents: [zendesk-agent](https://github.com/svantic/zendesk-agent) · [hubspot-agent](https://github.com/svantic/hubspot-agent) · [datadog-agent](https://github.com/svantic/datadog-agent)

---

## License

MIT
