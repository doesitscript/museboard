/**
 * Strict primitive decoders shared by signal, API, and experiment decoders.
 */

export type Obj = Record<string, unknown>;

export function asObj(raw: unknown, label: string): Obj {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new Error(`Expected object for ${label}`);
  }
  return raw as Obj;
}

export function asStr(raw: unknown, label: string): string {
  if (typeof raw !== "string" || raw.length === 0) {
    throw new Error(`Expected nonempty string for ${label}`);
  }
  return raw;
}

export function asOptStr(raw: unknown, label: string): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") {
    throw new Error(`Expected string|null for ${label}`);
  }
  return raw;
}

export function asFinite(raw: unknown, label: string): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    throw new Error(`Expected finite number for ${label}`);
  }
  return raw;
}

export function asPosFinite(raw: unknown, label: string): number {
  const n = asFinite(raw, label);
  if (n <= 0) throw new Error(`Expected finite number > 0 for ${label}`);
  return n;
}

export function asNonNegFinite(raw: unknown, label: string): number {
  const n = asFinite(raw, label);
  if (n < 0) throw new Error(`Expected finite number >= 0 for ${label}`);
  return n;
}

export function asOptFinite(raw: unknown, label: string): number | null {
  if (raw === null || raw === undefined) return null;
  return asFinite(raw, label);
}

export function asInt(raw: unknown, label: string, min = 0): number {
  const n = asFinite(raw, label);
  if (!Number.isInteger(n) || n < min) {
    throw new Error(`Expected integer >= ${String(min)} for ${label}`);
  }
  return n;
}

export function asOptInt(
  raw: unknown,
  label: string,
  min = -1e15,
): number | null {
  if (raw === null || raw === undefined) return null;
  return asInt(raw, label, min);
}

export function asBool(raw: unknown, label: string): boolean {
  if (typeof raw !== "boolean") {
    throw new Error(`Expected boolean for ${label}`);
  }
  return raw;
}

export function asEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  label: string,
): T {
  if (typeof raw !== "string" || !allowed.includes(raw as T)) {
    throw new Error(`Invalid enum value for ${label}`);
  }
  return raw as T;
}

export function asFiniteArray(raw: unknown, label: string): readonly number[] {
  if (!Array.isArray(raw)) throw new Error(`Expected array for ${label}`);
  return raw.map((item, idx) => asFinite(item, `${label}[${String(idx)}]`));
}

export function asIntArray(
  raw: unknown,
  label: string,
  min = 0,
): readonly number[] {
  if (!Array.isArray(raw)) throw new Error(`Expected array for ${label}`);
  return raw.map((item, idx) => asInt(item, `${label}[${String(idx)}]`, min));
}

export function asStringArray(raw: unknown, label: string): readonly string[] {
  if (!Array.isArray(raw)) throw new Error(`Expected array for ${label}`);
  return raw.map((item, idx) => asStr(item, `${label}[${String(idx)}]`));
}

export function assertRecursiveFinite(raw: unknown, label: string): void {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) {
      throw new Error(`Non-finite number in ${label}`);
    }
    return;
  }
  if (Array.isArray(raw)) {
    raw.forEach((item, idx) => {
      assertRecursiveFinite(item, `${label}[${String(idx)}]`);
    });
    return;
  }
  if (typeof raw === "object" && raw !== null) {
    for (const [k, v] of Object.entries(raw as Obj)) {
      assertRecursiveFinite(v, `${label}.${k}`);
    }
  }
}
