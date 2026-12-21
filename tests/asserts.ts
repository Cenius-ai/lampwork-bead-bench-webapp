/** Tiny assertion helpers so the suite needs no external dependency. */

function format(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function deepEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  return format(left) === format(right);
}

export function assert(
  condition: unknown,
  message = "expected the condition to hold",
): asserts condition {
  if (!condition) throw new Error(message);
}

export function assertEquals(actual: unknown, expected: unknown, message = ""): void {
  if (!deepEqual(actual, expected)) {
    throw new Error(
      `${message ? `${message}: ` : ""}expected ${format(expected)}, got ${format(actual)}`,
    );
  }
}

export function assertNotEquals(actual: unknown, expected: unknown, message = ""): void {
  if (deepEqual(actual, expected)) {
    throw new Error(
      `${message ? `${message}: ` : ""}expected a value other than ${format(expected)}`,
    );
  }
}

export function assertStringIncludes(haystack: string, needle: string, message = ""): void {
  if (!haystack.includes(needle)) {
    throw new Error(
      `${message ? `${message}: ` : ""}expected the text to include ${format(needle)}`,
    );
  }
}

export function assertMatch(value: string, pattern: RegExp, message = ""): void {
  if (!pattern.test(value)) {
    throw new Error(
      `${message ? `${message}: ` : ""}expected ${format(value)} to match ${pattern}`,
    );
  }
}

export function assertExists<T>(value: T | null | undefined, message = "expected a value"): T {
  if (value === null || value === undefined) throw new Error(message);
  return value;
}
