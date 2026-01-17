import fs from "fs";

const PATH = "./data/giveaways.json";

export function loadGiveaways() {
  if (!fs.existsSync(PATH)) fs.writeFileSync(PATH, "{}");
  return JSON.parse(fs.readFileSync(PATH, "utf8"));
}

export function saveGiveaways(data) {
  fs.writeFileSync(PATH, JSON.stringify(data, null, 2));
}
