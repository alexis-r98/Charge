/*
 * Aliments excluables. Une recette est écartée dès qu'un de ses ingrédients
 * correspond (recherche sans accents dans le nom de l'ingrédient).
 * Les aliments perso saisis par l'utilisateur sont cherchés tels quels.
 *
 * Exception : les intolérances marquées `adapt` (lactose, gluten) n'écartent rien.
 * Leurs ingrédients sont remplacés par une version compatible (voir ADAPT),
 * à poids et macros quasi identiques : lait → lait sans lactose, avoine → avoine
 * sans gluten, sauce soja → tamari, etc. Les produits laitiers stricts (allergie)
 * restent gérés par « laitier », qui exclut.
 */
export const FOODS = [
  { id: 'avocat', label: 'Avocat', re: /avocat/ },
  { id: 'poisson', label: 'Poisson', re: /saumon|truite|thon|cabillaud|poisson|sardine|maquereau/ },
  { id: 'fruits-mer', label: 'Fruits de mer', re: /crevette|moule|calamar|fruits de mer/ },
  { id: 'oeuf', label: 'Œufs', re: /\bœufs?\b|\boeufs?\b/ },
  { id: 'arachide', label: 'Cacahuète', re: /cacahuete|arachide/ },
  { id: 'fruits-coque', label: 'Fruits à coque', re: /amande|\bnoix\b(?! de coco)|noisette|pignon|cajou|pistache|pecan/ },
  { id: 'laitier', label: 'Produits laitiers', re: /\blait\b(?! de coco| d'amande| d’amande| d'avoine| d’avoine)|fromage|skyr|yaourt|creme liquide|creme fraiche|\bbeurre\b(?! de cacahuete| d'amande| d’amande)|parmesan|mozzarella|emmental|cheddar|feta|cottage|whey/ },
  { id: 'lactose', label: 'Lactose (adapté)', adapt: true },
  { id: 'gluten', label: 'Gluten (adapté)', adapt: true },
  { id: 'porc', label: 'Porc', re: /jambon|lardon|\bporc\b|chorizo|bacon/ },
  { id: 'boeuf', label: 'Bœuf', re: /bœuf|boeuf|steak/ },
  { id: 'volaille', label: 'Volaille', re: /poulet|dinde/ },
  { id: 'whey', label: 'Protéine en poudre', re: /whey|proteine de pois|proteine en poudre/ },
  { id: 'banane', label: 'Banane', re: /banane/ },
  { id: 'coco', label: 'Coco', re: /coco/ },
  { id: 'epice', label: 'Épicé', re: /chili|cajun|harissa|curry|piment/ },
];

/* Remplacements appliqués dans l'ordre, sur le nom affiché de l'ingrédient. */
export const ADAPT = {
  lactose: [
    [/\blait (entier|demi-écrémé)(?! sans)/i, 'lait $1 sans lactose'],
    [/^lait$/i, 'lait sans lactose'],
    [/ou demi-écrémé(?! sans)/i, 'ou demi-écrémé sans lactose'],
    [/crème liquide( \d+ %)?(?! sans)/i, 'crème liquide$1 sans lactose'],
    [/fromage blanc( 3 %| entier)?(?! sans)/i, 'fromage blanc$1 sans lactose'],
    [/fromage frais(?! sans)/i, 'fromage frais sans lactose'],
    [/\bskyr\b(?! sans)/i, 'skyr sans lactose'],
    [/\bmozzarella\b(?! sans)/i, 'mozzarella sans lactose'],
    [/\bwhey\b(?! isolate)/i, 'whey isolate'],
  ],
  gluten: [
    [/flocons d'avoine(?! sans)/i, "flocons d'avoine sans gluten"],
    [/lait d'avoine(?! sans)/i, "lait d'avoine sans gluten"],
    [/avoine en poudre(?! sans)/i, 'avoine en poudre sans gluten'],
    [/avoine instantanée(?! sans)/i, 'avoine instantanée sans gluten'],
    [/pâtes complètes/i, 'pâtes sans gluten'],
    [/\bpâtes\b(?! sans)/i, 'pâtes sans gluten'],
    [/pain de mie complet/i, 'pain de mie sans gluten'],
    [/pain complet au levain/i, 'pain sans gluten'],
    [/pain complet/i, 'pain sans gluten'],
    [/bagel complet/i, 'bagel sans gluten'],
    [/^bagel$/i, 'bagel sans gluten'],
    [/tortilla de blé/i, 'tortilla sans gluten'],
    [/nouilles de blé/i, 'nouilles de riz'],
    [/semoule \(crue\)/i, 'quinoa (cru)'],
    [/\bsemoule\b/i, 'quinoa'],
    [/\bgranola\b(?! sans)/i, 'granola sans gluten'],
    [/gnocchi frais/i, 'gnocchi sans gluten'],
    [/sauce soja/i, 'tamari (sauce soja sans gluten)'],
  ],
};

/** Nom de l'ingrédient adapté aux intolérances cochées (lactose, gluten). */
export function adaptName(name, excluded = []) {
  let out = String(name ?? '');
  for (const id of excluded) for (const [re, rep] of ADAPT[id] || []) out = out.replace(re, rep);
  return out;
}

/** Ingrédients de la recette, adaptés. */
export const adaptIngredients = (recipe, excluded = []) =>
  recipe.ingredients.map(([q, n]) => [q, adaptName(n, excluded)]);

/** La recette a-t-elle été adaptée ? Renvoie les libellés concernés (ex. ['Gluten']). */
export function adaptedFor(recipe, excluded = []) {
  return FOODS.filter((f) => f.adapt && excluded.includes(f.id)
    && recipe.ingredients.some(([, n]) => adaptName(n, [f.id]) !== n))
    .map((f) => f.label.replace(/ \(adapté\)$/, ''));
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
const normKeepOe = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Aliments exclus présents dans la recette (libellés), ou [] si elle passe. */
export function blockedBy(recipe, excluded = [], custom = []) {
  if (!excluded.length && !custom.length) return [];
  const names = recipe.ingredients.map((i) => i[1]);
  const hits = [];
  for (const f of FOODS) {
    if (f.adapt || !excluded.includes(f.id)) continue;
    if (names.some((n) => f.re.test(normKeepOe(n)) || f.re.test(norm(n)))) hits.push(f.label);
  }
  for (const c of custom) {
    const needle = norm(c).trim();
    if (needle && names.some((n) => norm(n).includes(needle))) hits.push(c);
  }
  return hits;
}
