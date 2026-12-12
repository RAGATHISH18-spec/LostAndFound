import test from "node:test";
import assert from "node:assert/strict";
import { computeMatchScore, attachBestMatchScore } from "../src/utils/matching.js";

test("computeMatchScore scores matching category, colour, brand, location, and keywords highly", () => {
  const lost = {
    name: "Blue Hydro Flask",
    category: "Accessories",
    description: "Insulated bottle with a small mountain sticker.",
    brand: "Hydro Flask",
    colour: "Ocean blue",
    location: "North Library, 2nd floor",
  };
  const found = {
    name: "Blue insulated bottle",
    category: "Accessories",
    description: "Blue metal water bottle, mountain decal on the side.",
    brand: "Hydro Flask",
    colour: "Blue",
    location: "North Library",
  };

  const score = computeMatchScore(lost, found);
  assert.ok(score >= 70, `Expected high score >= 70, got ${score}`);
});

test("computeMatchScore returns low score for unrelated items", () => {
  const lost = {
    name: "Blue Hydro Flask",
    category: "Accessories",
    description: "Insulated water bottle",
    brand: "Hydro Flask",
    colour: "Blue",
    location: "North Library",
  };
  const found = {
    name: "Black Laptop Charger",
    category: "Electronics",
    description: "USB-C power adapter",
    brand: "Dell",
    colour: "Black",
    location: "Gymnasium",
  };

  const score = computeMatchScore(lost, found);
  assert.equal(score, 0);
});

test("attachBestMatchScore assigns the highest match score across user lost items", () => {
  const lostItems = [
    {
      name: "Green Notebook",
      category: "Books & Notes",
      description: "Ruled A5 notebook",
      brand: "Moleskine",
      colour: "Green",
      location: "Cafeteria",
    },
  ];
  const foundItems = [
    {
      id: "F-1001",
      name: "Green ruled notebook",
      category: "Books & Notes",
      description: "Moleskine A5 notebook",
      brand: "Moleskine",
      colour: "Green",
      location: "Cafeteria",
    },
    {
      id: "F-1002",
      name: "Red Umbrella",
      category: "Other",
      description: "Compact umbrella",
      brand: "Totes",
      colour: "Red",
      location: "Bus Stop",
    },
  ];

  const scored = attachBestMatchScore(foundItems, lostItems);
  assert.ok(scored[0].match >= 80);
  assert.equal(scored[1].match, 0);
});
