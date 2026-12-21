/**
 * Server-side validation. Every form post runs through here, even though the
 * form already checks the obvious cases: the request body is the only thing the
 * server can trust.
 *
 * Each validator returns
 *   - `values`: the raw submitted values, so a rejected form can be re-rendered
 *     with the user's typing intact;
 *   - `errors`: a per-field message map (empty when the payload is acceptable);
 *   - `data`: the parsed, typed record, present only when `errors` is empty.
 */

import { COMMISSION_STATUSES, type CommissionStatus } from "./models.ts";
import { isRealDate } from "./util.ts";

export { COMMISSION_STATUSES };
export type { CommissionStatus };

export type FormValues = Record<string, string>;
export type FieldErrors = Record<string, string>;

export interface Validated<T> {
  values: FormValues;
  errors: FieldErrors;
  data: T | null;
}

export interface RodData {
  colourCode: string;
  colourName: string;
  coe: number;
  diameterMm: number;
  rodsInStock: number;
  location: string;
  notes: string;
}

export interface BatchData {
  batchName: string;
  beadCount: number;
  glassColourCodes: string;
  rampRateCPerHour: number;
  holdTempC: number;
  holdMinutes: number;
  coolRateCPerHour: number;
  notes: string;
}

export interface CommissionData {
  title: string;
  customerName: string;
  customerEmail: string;
  beadDescription: string;
  mandrelSizeMm: number;
  quantity: number;
  dueDate: string;
  status: CommissionStatus;
  notes: string;
}

/** Borosilicate schedule the new-batch form starts from. */
export const DEFAULT_SCHEDULE = {
  rampRateCPerHour: "200",
  holdTempC: "520",
  holdMinutes: "90",
  coolRateCPerHour: "100",
};

export const DEFAULT_COE = "33";

function trimmed(values: FormValues, key: string): string {
  return (values[key] ?? "").trim();
}

function readDecimal(raw: string): number | null {
  if (raw === "") return null;
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function readInteger(raw: string): number | null {
  if (raw === "") return null;
  return /^-?\d+$/.test(raw) ? Number(raw) : null;
}

export function validateRod(values: FormValues): Validated<RodData> {
  const errors: FieldErrors = {};

  const colourCode = trimmed(values, "colourCode");
  if (colourCode === "") errors.colourCode = "Colour code is required.";

  const coeRaw = trimmed(values, "coe");
  let coe = 33;
  if (coeRaw === "") {
    coe = 33;
  } else {
    const parsed = readDecimal(coeRaw);
    if (parsed === null) {
      errors.coe = "COE must be a number.";
    } else if (parsed < 1 || parsed > 200) {
      errors.coe = "COE must be between 1 and 200.";
    } else {
      coe = parsed;
    }
  }

  const diameterRaw = trimmed(values, "diameterMm");
  let diameterMm = 0;
  const diameter = readDecimal(diameterRaw);
  if (diameter === null || diameter <= 0) {
    errors.diameterMm = "Diameter must be greater than 0.";
  } else {
    diameterMm = diameter;
  }

  const stockRaw = trimmed(values, "rodsInStock");
  let rodsInStock = 0;
  if (stockRaw !== "") {
    const parsed = readInteger(stockRaw);
    if (parsed === null) {
      errors.rodsInStock = "Rods in stock must be a whole number.";
    } else if (parsed < 0) {
      errors.rodsInStock = "Rods in stock cannot be negative.";
    } else {
      rodsInStock = parsed;
    }
  }

  return {
    values,
    errors,
    data: hasErrors(errors) ? null : {
      colourCode,
      colourName: trimmed(values, "colourName"),
      coe,
      diameterMm,
      rodsInStock,
      location: trimmed(values, "location"),
      notes: trimmed(values, "notes"),
    },
  };
}

export function validateBatch(values: FormValues): Validated<BatchData> {
  const errors: FieldErrors = {};

  const batchName = trimmed(values, "batchName");
  if (batchName === "") errors.batchName = "Batch name is required.";

  const beadRaw = trimmed(values, "beadCount");
  let beadCount = 0;
  if (beadRaw !== "") {
    const parsed = readInteger(beadRaw);
    if (parsed === null || parsed < 0) {
      errors.beadCount = "Bead count must be a whole number of 0 or more.";
    } else {
      beadCount = parsed;
    }
  }

  const holdTempRaw = trimmed(values, "holdTempC");
  let holdTempC = 0;
  const holdTemp = readDecimal(holdTempRaw);
  if (holdTemp === null) {
    errors.holdTempC = "Hold temperature is required.";
  } else if (holdTemp < 100 || holdTemp > 1000) {
    errors.holdTempC = "Hold temperature must be between 100 and 1000 \u00b0C.";
  } else {
    holdTempC = holdTemp;
  }

  const holdMinutesRaw = trimmed(values, "holdMinutes");
  let holdMinutes = 0;
  const holdMinutesValue = readDecimal(holdMinutesRaw);
  if (holdMinutesValue === null || holdMinutesValue <= 0) {
    errors.holdMinutes = "Hold minutes must be greater than 0.";
  } else {
    holdMinutes = holdMinutesValue;
  }

  const rampRateCPerHour = readSuppliedRate(
    trimmed(values, "rampRateCPerHour"),
    "rampRateCPerHour",
    "Ramp rate",
    errors,
  );
  const coolRateCPerHour = readSuppliedRate(
    trimmed(values, "coolRateCPerHour"),
    "coolRateCPerHour",
    "Cool rate",
    errors,
  );

  return {
    values,
    errors,
    data: hasErrors(errors) ? null : {
      batchName,
      beadCount,
      glassColourCodes: trimmed(values, "glassColourCodes"),
      rampRateCPerHour,
      holdTempC,
      holdMinutes,
      coolRateCPerHour,
      notes: trimmed(values, "notes"),
    },
  };
}

/** Ramp and cool rates are optional, but when supplied they must be greater than zero. */
function readSuppliedRate(
  raw: string,
  field: string,
  label: string,
  errors: FieldErrors,
): number {
  if (raw === "") return 0;
  const parsed = readDecimal(raw);
  if (parsed === null || parsed <= 0) {
    errors[field] = `${label} must be greater than 0 when supplied.`;
    return 0;
  }
  return parsed;
}

export function validateCommission(values: FormValues): Validated<CommissionData> {
  const errors: FieldErrors = {};

  const title = trimmed(values, "title");
  if (title === "") errors.title = "Commission title is required.";

  const customerName = trimmed(values, "customerName");
  if (customerName === "") errors.customerName = "Customer name is required.";

  const customerEmail = trimmed(values, "customerEmail").toLowerCase();
  if (customerEmail === "") errors.customerEmail = "Customer email is required.";

  const mandrelRaw = trimmed(values, "mandrelSizeMm");
  let mandrelSizeMm = 0;
  const mandrel = readDecimal(mandrelRaw);
  if (mandrel === null || mandrel <= 0) {
    errors.mandrelSizeMm = "Mandrel size must be greater than 0.";
  } else {
    mandrelSizeMm = mandrel;
  }

  const quantityRaw = trimmed(values, "quantity");
  let quantity = 1;
  if (quantityRaw !== "") {
    const parsed = readInteger(quantityRaw);
    if (parsed === null || parsed < 1) {
      errors.quantity = "Quantity must be a whole number of 1 or more.";
    } else {
      quantity = parsed;
    }
  }

  const dueDate = trimmed(values, "dueDate");
  if (dueDate === "") {
    errors.dueDate = "Due date is required.";
  } else if (!isRealDate(dueDate)) {
    errors.dueDate = "Due date must be a real date in YYYY-MM-DD form.";
  }

  const statusRaw = trimmed(values, "status") || "open";
  const status = isCommissionStatus(statusRaw) ? statusRaw : null;
  if (status === null) {
    errors.status = `Status must be one of ${COMMISSION_STATUSES.join(", ")}.`;
  }

  return {
    values,
    errors,
    data: hasErrors(errors) || status === null ? null : {
      title,
      customerName,
      customerEmail,
      beadDescription: trimmed(values, "beadDescription"),
      mandrelSizeMm,
      quantity,
      dueDate,
      status,
      notes: trimmed(values, "notes"),
    },
  };
}

export function isCommissionStatus(value: string): value is CommissionStatus {
  return (COMMISSION_STATUSES as readonly string[]).includes(value);
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
