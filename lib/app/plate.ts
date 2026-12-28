/**
 * Plate numbers are typed the way they look on the plate ("KAN-123 AB",
 * "LAG/456/XY") but compared and sent in one clean form ("KAN123AB"), the form
 * the server stores. Same rules as the mobile app's utils/plate.ts.
 */
export const normalizePlate = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** The server's rule: 5 to 10 letters and digits, with at least one letter. */
export const isValidPlate = (text: string) => /^(?=.*[A-Z])[A-Z0-9]{5,10}$/.test(normalizePlate(text));

export const PLATE_HINT = "Enter your plate number as it is on the plate, e.g. KAN123AB.";
