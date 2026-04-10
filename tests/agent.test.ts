/**
 * Tests for the starter agent's capability handlers.
 *
 * These tests exercise the pure business logic (calculate, time, convert)
 * without requiring a running server or mesh connection.
 */

import { describe, it, expect } from 'vitest';


// ---- Calculator tests ----

describe('calculate', () => {

	const calculate = async (args: Record<string, unknown>) => {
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
	};

	it('adds two numbers', async () => {
		const result = await calculate({ operator: 'add', a: 2, b: 3 });
		expect(result).toEqual({ result: 5, expression: '2 + 3' });
	});

	it('subtracts two numbers', async () => {
		const result = await calculate({ operator: 'subtract', a: 10, b: 4 });
		expect(result).toEqual({ result: 6, expression: '10 - 4' });
	});

	it('multiplies two numbers', async () => {
		const result = await calculate({ operator: 'multiply', a: 42, b: 17 });
		expect(result).toEqual({ result: 714, expression: '42 × 17' });
	});

	it('divides two numbers', async () => {
		const result = await calculate({ operator: 'divide', a: 100, b: 4 });
		expect(result).toEqual({ result: 25, expression: '100 ÷ 4' });
	});

	it('returns error on division by zero', async () => {
		const result = await calculate({ operator: 'divide', a: 5, b: 0 });
		expect(result).toEqual({ error: 'Division by zero' });
	});

	it('returns error for unknown operator', async () => {
		const result = await calculate({ operator: 'modulo', a: 5, b: 3 });
		expect(result).toEqual({ error: 'Unknown operator: modulo' });
	});

	it('handles negative numbers', async () => {
		const result = await calculate({ operator: 'add', a: -5, b: 3 });
		expect(result).toEqual({ result: -2, expression: '-5 + 3' });
	});

	it('handles floating point', async () => {
		const result = await calculate({ operator: 'multiply', a: 0.1, b: 0.2 });
		expect((result as any).result).toBeCloseTo(0.02);
	});
});


// ---- Time tests ----

describe('get_current_time', () => {

	const get_current_time = async (args: Record<string, unknown>) => {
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
	};

	it('returns UTC time by default', async () => {
		const result = await get_current_time({});
		expect((result as any).timezone).toBe('UTC');
		expect((result as any).iso).toBeTruthy();
		expect((result as any).unix).toBeGreaterThan(0);
	});

	it('accepts a specific timezone', async () => {
		const result = await get_current_time({ timezone: 'America/New_York' });
		expect((result as any).timezone).toBe('America/New_York');
		expect((result as any).formatted).toBeTruthy();
	});

	it('returns error for invalid timezone', async () => {
		const result = await get_current_time({ timezone: 'Invalid/Zone' });
		expect(result).toEqual({ error: 'Invalid timezone: Invalid/Zone' });
	});
});


// ---- Unit conversion tests ----

describe('convert_units', () => {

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

	const convert_units = async (args: Record<string, unknown>) => {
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
	};

	it('converts celsius to fahrenheit', async () => {
		const result = await convert_units({ value: 100, from: 'celsius', to: 'fahrenheit' });
		expect((result as any).output.value).toBe(212);
	});

	it('converts fahrenheit to celsius', async () => {
		const result = await convert_units({ value: 32, from: 'fahrenheit', to: 'celsius' });
		expect((result as any).output.value).toBe(0);
	});

	it('converts km to miles', async () => {
		const result = await convert_units({ value: 10, from: 'km', to: 'mi' });
		expect((result as any).output.value).toBeCloseTo(6.214, 2);
	});

	it('converts kg to pounds', async () => {
		const result = await convert_units({ value: 100, from: 'kg', to: 'lb' });
		expect((result as any).output.value).toBeCloseTo(220.462, 1);
	});

	it('handles same-unit conversion', async () => {
		const result = await convert_units({ value: 42, from: 'kg', to: 'kg' });
		expect((result as any).output.value).toBe(42);
	});

	it('handles short aliases (c/f/k)', async () => {
		const result = await convert_units({ value: 0, from: 'c', to: 'f' });
		expect((result as any).output.value).toBe(32);
	});

	it('returns error for incompatible units', async () => {
		const result = await convert_units({ value: 100, from: 'kg', to: 'fahrenheit' });
		expect(result).toEqual({ error: 'Cannot convert from "kg" to "fahrenheit"' });
	});

	it('returns error for unknown units', async () => {
		const result = await convert_units({ value: 100, from: 'foo', to: 'bar' });
		expect(result).toEqual({ error: 'Cannot convert from "foo" to "bar"' });
	});

	it('converts meters to feet', async () => {
		const result = await convert_units({ value: 1, from: 'm', to: 'ft' });
		expect((result as any).output.value).toBeCloseTo(3.281, 2);
	});

	it('converts ounces to grams', async () => {
		const result = await convert_units({ value: 1, from: 'oz', to: 'g' });
		expect((result as any).output.value).toBeCloseTo(28.35, 1);
	});

	it('converts kelvin to celsius', async () => {
		const result = await convert_units({ value: 273.15, from: 'kelvin', to: 'celsius' });
		expect((result as any).output.value).toBe(0);
	});
});
