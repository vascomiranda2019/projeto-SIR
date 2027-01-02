import { HttpError } from '../middleware/errors.js';

export function boundedNumber(value, field, min, max, integer = false) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    throw new HttpError(400, `Indique ${field} válido.`);
  }
  return value;
}
