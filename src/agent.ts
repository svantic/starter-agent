/**
 * Svantic Starter Agent
 *
 * A minimal agent with three capabilities: calculate, get_current_time,
 * and convert_units. No external API keys required — just Svantic
 * credentials to connect to the mesh.
 *
 * Run:  npm run dev
 * Test: npm test
 */

import 'dotenv/config';
import { Agent } from '@svantic/sdk';


// ---- Create the agent ----

const agent = new Agent({
	name: process.env.AGENT_NAME ?? 'starter-agent',
	description:
		'A simple utility agent that can do math, tell the time, ' +
		'and convert between units. Great for learning Svantic.',
	version: '1.0.0',
	port: parseInt(process.env.AGENT_PORT ?? '4000', 10),
	mesh: {
		client_id: process.env.SAVANT_CLIENT_ID,
		client_secret: process.env.SAVANT_CLIENT_SECRET,
	},
});


// ---- Capabilities ----

agent.define_capability({
	name: 'calculate',
	description: 'Perform basic arithmetic: add, subtract, multiply, or divide two numbers.',
	parameters: {
		type: 'object',
		properties: {
			operator: {
				type: 'string',
				enum: ['add', 'subtract', 'multiply', 'divide'],
				description: 'The arithmetic operation to perform',
			},
			a: { type: 'number', description: 'First operand' },
			b: { type: 'number', description: 'Second operand' },
		},
		required: ['operator', 'a', 'b'],
	},
	handler: async (args) => {

		const a = args.a as number;
		const b = args.b as number;
		const op = args.operator as string;

		switch (op) {
			case 'add':      return { result: a + b, expression: `${a} + ${b}` };
			case 'subtract': return { result: a - b, expression: `${a} - ${b}` };
			case 'multiply': return { result: a * b, expression: `${a} × ${b}` };
			case 'divide':
				if (b === 0) return { error: 'Division by zero' };
				return { result: a / b, expression: `${a} ÷ ${b}` };
			default:
				return { error: `Unknown operator: ${op}` };
		}
	},
});


agent.define_capability({
	name: 'get_current_time',
	description: 'Returns the current date and time in the specified timezone (defaults to UTC).',
	parameters: {
		type: 'object',
		properties: {
			timezone: {
				type: 'string',
				description: 'IANA timezone (e.g. "America/New_York", "Europe/London"). Defaults to UTC.',
			},
		},
	},
	handler: async (args) => {

		const tz = (args.timezone as string) || 'UTC';

		try {
			const now = new Date();
			const formatted = now.toLocaleString('en-US', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' });

			return {
				timezone: tz,
				formatted,
				iso: now.toISOString(),
				unix: Math.floor(now.getTime() / 1000),
			};
		} catch {
			return { error: `Invalid timezone: ${tz}` };
		}
	},
});


agent.define_capability({
	name: 'convert_units',
	description: 'Convert a value between units. Supports temperature (C/F/K), distance (km/mi/m/ft), and weight (kg/lb/oz/g).',
	parameters: {
		type: 'object',
		properties: {
			value: { type: 'number', description: 'The numeric value to convert' },
			from: { type: 'string', description: 'Source unit (e.g. "celsius", "km", "kg")' },
			to: { type: 'string', description: 'Target unit (e.g. "fahrenheit", "mi", "lb")' },
		},
		required: ['value', 'from', 'to'],
	},
	handler: async (args) => {

		const value = args.value as number;
		const from = (args.from as string).toLowerCase();
		const to = (args.to as string).toLowerCase();

		const result = convert(value, from, to);

		if (result === null) {
			return { error: `Cannot convert from "${from}" to "${to}"` };
		}

		return {
			input: { value, unit: from },
			output: { value: Math.round(result * 1000) / 1000, unit: to },
		};
	},
});


// ---- Start the agent ----

await agent.start();

console.log('Starter agent is running. Try asking: "What is 42 times 17?"');


// ---- Unit conversion logic ----

type ConversionMap = Record<string, Record<string, (v: number) => number>>;

const conversions: ConversionMap = {
	celsius:     { fahrenheit: (v) => v * 9 / 5 + 32, kelvin: (v) => v + 273.15 },
	fahrenheit:  { celsius: (v) => (v - 32) * 5 / 9, kelvin: (v) => (v - 32) * 5 / 9 + 273.15 },
	kelvin:      { celsius: (v) => v - 273.15, fahrenheit: (v) => (v - 273.15) * 9 / 5 + 32 },
	km:          { mi: (v) => v * 0.621371, m: (v) => v * 1000, ft: (v) => v * 3280.84 },
	mi:          { km: (v) => v * 1.60934, m: (v) => v * 1609.34, ft: (v) => v * 5280 },
	m:           { km: (v) => v / 1000, mi: (v) => v / 1609.34, ft: (v) => v * 3.28084 },
	ft:          { km: (v) => v / 3280.84, mi: (v) => v / 5280, m: (v) => v / 3.28084 },
	kg:          { lb: (v) => v * 2.20462, oz: (v) => v * 35.274, g: (v) => v * 1000 },
	lb:          { kg: (v) => v / 2.20462, oz: (v) => v * 16, g: (v) => v * 453.592 },
	oz:          { kg: (v) => v / 35.274, lb: (v) => v / 16, g: (v) => v * 28.3495 },
	g:           { kg: (v) => v / 1000, lb: (v) => v / 453.592, oz: (v) => v / 28.3495 },
	c:           { f: (v) => v * 9 / 5 + 32, k: (v) => v + 273.15 },
	f:           { c: (v) => (v - 32) * 5 / 9, k: (v) => (v - 32) * 5 / 9 + 273.15 },
	k:           { c: (v) => v - 273.15, f: (v) => (v - 273.15) * 9 / 5 + 32 },
};

function convert(value: number, from: string, to: string): number | null {
	if (from === to) return value;
	return conversions[from]?.[to]?.(value) ?? null;
}
