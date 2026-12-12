import { Item } from "../models/Item.js";
import { Claim } from "../models/Claim.js";

async function generateUniqueCode(Model, prefix, min, max) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const number = Math.floor(min + Math.random() * (max - min));
    const code = `${prefix}-${number}`;
    const exists = await Model.exists({ code });
    if (!exists) return code;
  }
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

export function generateItemCode(kind) {
  return kind === "lost"
    ? generateUniqueCode(Item, "L", 2000, 9999)
    : generateUniqueCode(Item, "F", 3000, 9999);
}

export function generateClaimCode() {
  return generateUniqueCode(Claim, "C", 1000, 9999);
}
