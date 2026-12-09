/** Four small entry points select existing authoring and presentation workflows. */
export const RECIPES = [
  { name: "instant-legacy", command: "instant/legacy", mode: "instant", presentation: "legacy", skill: ".agents/skills/instant-legacy/SKILL.md" },
  { name: "instant-new", command: "instant/new", mode: "instant", presentation: "new", skill: ".agents/skills/instant-new/SKILL.md" },
  { name: "deep-legacy", command: "deep/legacy", mode: "deep", presentation: "legacy", skill: ".agents/skills/deep-legacy/SKILL.md" },
  { name: "deep-new", command: "deep/new", mode: "deep", presentation: "new", skill: ".agents/skills/deep-new/SKILL.md" },
] as const;

export function recipeFor(command: string | undefined) {
  const key = command?.replace(/^\//, "");
  return RECIPES.find((recipe) => recipe.name === key || recipe.command === key);
}
