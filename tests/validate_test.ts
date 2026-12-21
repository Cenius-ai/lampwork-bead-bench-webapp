/** Validation rules for rods, batches and commissions, including the status enum. */

import { assertEquals, assertMatch, assertStringIncludes } from "./asserts.ts";
import {
  COMMISSION_STATUSES,
  DEFAULT_SCHEDULE,
  hasErrors,
  validateBatch,
  validateCommission,
  validateRod,
} from "../src/validate.ts";
import { hashPassword, newSalt, verifyPassword } from "../src/password.ts";

Deno.test("validateRod: reports COE and diameter separately and refuses the record", () => {
  const result = validateRod({
    colourCode: "NS-013 Star White",
    coe: "abc",
    diameterMm: "0",
    rodsInStock: "4",
  });

  assertEquals(result.data, null, "no record is produced");
  assertEquals(result.errors.coe, "COE must be a number.", "COE is flagged");
  assertEquals(result.errors.diameterMm, "Diameter must be greater than 0.", "diameter is flagged");
  assertEquals(result.errors.colourCode, undefined, "the valid colour code is not flagged");
  assertEquals(result.values.coe, "abc", "the typed value is preserved for re-rendering");
});

Deno.test("validateRod: requires a colour code and keeps COE prefilled to 33 by default", () => {
  const missingCode = validateRod({ colourCode: "  ", coe: "33", diameterMm: "7" });
  assertEquals(missingCode.errors.colourCode, "Colour code is required.", "colour code required");

  const defaults = validateRod({ colourCode: "GA-Cobalt 1", diameterMm: "7" });
  const data = defaults.data;
  if (!data) throw new Error("expected a valid rod");
  assertEquals(data.coe, 33, "borosilicate COE default applied");
  assertEquals(data.rodsInStock, 0, "stock defaults to zero");
  assertEquals(data.colourName, "", "optional fields default to empty text");
});

Deno.test("validateRod: rejects a COE outside the 1 to 200 range", () => {
  const tooHigh = validateRod({ colourCode: "X", coe: "220", diameterMm: "7" });
  assertEquals(tooHigh.errors.coe, "COE must be between 1 and 200.", "220 is rejected");
  const tooLow = validateRod({ colourCode: "X", coe: "0", diameterMm: "7" });
  assertEquals(tooLow.errors.coe, "COE must be between 1 and 200.", "0 is rejected");
  const negativeStock = validateRod({
    colourCode: "X",
    coe: "33",
    diameterMm: "7",
    rodsInStock: "-2",
  });
  assertEquals(
    negativeStock.errors.rodsInStock,
    "Rods in stock cannot be negative.",
    "negative stock is rejected",
  );
});

Deno.test("validateBatch: enforces the hold temperature window and hold minutes", () => {
  const tooHot = validateBatch({
    batchName: "Test run",
    holdTempC: "1200",
    holdMinutes: "90",
  });
  assertEquals(tooHot.data, null, "nothing is stored for an impossible temperature");
  assertStringIncludes(tooHot.errors.holdTempC, "between 100 and 1000", "the range is named");

  const zeroMinutes = validateBatch({
    batchName: "Test run",
    holdTempC: "520",
    holdMinutes: "0",
  });
  assertEquals(zeroMinutes.errors.holdMinutes, "Hold minutes must be greater than 0.", "flagged");

  const blankMinutes = validateBatch({ batchName: "Test run", holdTempC: "520", holdMinutes: "" });
  assertEquals(blankMinutes.errors.holdMinutes, "Hold minutes must be greater than 0.", "flagged");
});

Deno.test("validateBatch: accepts the default borosilicate schedule and rejects a zero ramp rate", () => {
  const accepted = validateBatch({
    batchName: "Amber test run",
    beadCount: "12",
    glassColourCodes: "GA-Amber Purple",
    ...DEFAULT_SCHEDULE,
  });
  const data = accepted.data;
  if (!data) throw new Error("expected the default schedule to validate");
  assertEquals(data.holdTempC, 520, "hold temperature parsed");
  assertEquals(data.holdMinutes, 90, "hold minutes parsed");
  assertEquals(data.rampRateCPerHour, 200, "ramp rate parsed");
  assertEquals(data.coolRateCPerHour, 100, "cool rate parsed");

  const zeroRamp = validateBatch({
    batchName: "Test run",
    rampRateCPerHour: "0",
    holdTempC: "520",
    holdMinutes: "60",
  });
  assertEquals(
    zeroRamp.errors.rampRateCPerHour,
    "Ramp rate must be greater than 0 when supplied.",
    "a supplied zero rate is rejected",
  );

  const unrecordedRamp = validateBatch({
    batchName: "Test run",
    rampRateCPerHour: "",
    holdTempC: "520",
    holdMinutes: "60",
  });
  assertEquals(unrecordedRamp.data?.rampRateCPerHour, 0, "a blank ramp is recorded as unset");
});

Deno.test("validateCommission: rejects an unknown status and names the permitted values", () => {
  const result = validateCommission({
    title: "Hoop earrings",
    customerName: "Rowan Ellery",
    customerEmail: "rowan@example.com",
    mandrelSizeMm: "3.2",
    quantity: "3",
    dueDate: "2026-06-14",
    status: "done",
  });

  assertEquals(result.data, null, "the record is not written");
  assertEquals(
    result.errors.status,
    "Status must be one of open, in-progress, complete, cancelled.",
    "the four permitted values are named",
  );
  assertEquals(
    COMMISSION_STATUSES.join(","),
    "open,in-progress,complete,cancelled",
    "the enum is the single source of truth",
  );
});

Deno.test("validateCommission: accepts a plain payload and defaults to open with quantity 1", () => {
  const result = validateCommission({
    title: "Midsummer hoop earrings",
    customerName: "Rowan Ellery",
    customerEmail: "ROWAN.Ellery@Example.com",
    mandrelSizeMm: "3.2",
    dueDate: "2026-06-14",
  });
  const data = result.data;
  if (!data) throw new Error("expected a valid commission");
  assertEquals(data.status, "open", "status defaults to open");
  assertEquals(data.quantity, 1, "quantity defaults to 1");
  assertEquals(data.customerEmail, "rowan.ellery@example.com", "email is stored lowercased");
  assertEquals(data.mandrelSizeMm, 3.2, "mandrel size parsed as a number");
});

Deno.test("validateCommission: flags mandrel size, quantity and a non-date due date separately", () => {
  const result = validateCommission({
    title: "Hoop earrings",
    customerName: "Rowan Ellery",
    customerEmail: "rowan@example.com",
    mandrelSizeMm: "0",
    quantity: "0",
    dueDate: "next tuesday",
  });

  assertEquals(
    result.errors.mandrelSizeMm,
    "Mandrel size must be greater than 0.",
    "mandrel flagged",
  );
  assertEquals(
    result.errors.quantity,
    "Quantity must be a whole number of 1 or more.",
    "quantity flagged",
  );
  assertEquals(
    result.errors.dueDate,
    "Due date must be a real date in YYYY-MM-DD form.",
    "due date flagged",
  );
  assertEquals(result.errors.title, undefined, "the entered title is kept");
  assertEquals(hasErrors(result.errors), true, "the payload is rejected");

  const impossible = validateCommission({
    title: "Hoop earrings",
    customerName: "Rowan Ellery",
    customerEmail: "rowan@example.com",
    mandrelSizeMm: "3.2",
    dueDate: "2025-02-30",
  });
  assertEquals(
    impossible.errors.dueDate,
    "Due date must be a real date in YYYY-MM-DD form.",
    "a non-existent calendar day is rejected",
  );
});

Deno.test("password: a salted PBKDF2 hash verifies only the original password", async () => {
  const salt = newSalt();
  const hash = await hashPassword("cenius", salt);
  const secondSalt = newSalt();

  assertMatch(hash, /^[A-Za-z0-9+/=]+$/, "the hash is base64 text");
  assertEquals(await verifyPassword("cenius", salt, hash), true, "the original password verifies");
  assertEquals(await verifyPassword("cEnius", salt, hash), false, "a different password fails");
  assertEquals(await verifyPassword("cenius", secondSalt, hash), false, "a different salt fails");
  assertMatch(salt, /^[A-Za-z0-9+/=]+$/, "the salt is base64 text");
});
