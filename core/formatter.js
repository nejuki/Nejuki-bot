// core/formatter.js
import { resolveVariables } from "./variables.js";

/**
 * Apply variables to text
 * @param {string} text
 * @param {Object} ctx
 * @returns {string}
 */
export function applyVariables(text, ctx = {}) {
  if (!text || typeof text !== "string") return "";

  let output = text;
  const vars = resolveVariables(ctx);

  /* ===== BASIC VARIABLES ===== */
  for (const [key, value] of Object.entries(vars)) {
    output = output.split(key).join(String(value));
  }

  /* ===== RANDOM ===== */
  output = output.replace(
    /\{random\.([0-9]+)-([0-9]+)\}/g,
    (_, min, max) =>
      Math.floor(Math.random() * (Number(max) - Number(min) + 1)) +
      Number(min)
  );

  /* ===== UPPER / LOWER ===== */
  output = output.replace(/\{upper:(.*?)\}/g, (_, t) => t.toUpperCase());
  output = output.replace(/\{lower:(.*?)\}/g, (_, t) => t.toLowerCase());

  /* ===== REPLACE ===== */
  output = output.replace(
    /\{replace:(.*?)\|(.*?)\|(.*?)\}/g,
    (_, base, a, b) => base.split(a).join(b)
  );

  /* ===== SAFE MATH ===== */
  output = output.replace(/\{math:([0-9+\-*/ ().]+)\}/g, (_, expr) => {
    try {
      if (!/^[0-9+\-*/ ().]+$/.test(expr)) return "NaN";
      // eslint-disable-next-line no-new-func
      return Function(`"use strict"; return (${expr})`)();
    } catch {
      return "NaN";
    }
  });

  return output;
}
