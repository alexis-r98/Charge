import assert from 'node:assert/strict';
import { RECIPES } from '../js/data-recipes.js';
import { blockedBy, FOODS, adaptName, adaptedFor } from '../js/foods.js';

const ids = new Set(RECIPES.map((r) => r.id));
assert.equal(ids.size, RECIPES.length, 'ids uniques');
const by = (food) => RECIPES.filter((r) => blockedBy(r, [food]).length).map((r) => r.id);

// avocat : uniquement les 4 recettes qui en contiennent
assert.deepEqual(by('avocat').sort(), ['g-avocat-mct', 'm-brouillade-saumon', 'm-saumon-riz-avocat']);
for (const id of by('avocat')) assert.match(JSON.stringify(RECIPES.find((r) => r.id === id).ingredients), /avocat/);
assert.ok(by('avocat').length >= 3);
// œufs ≠ bœuf
assert.ok(!by('oeuf').includes('m-bowl-boeuf-patate-douce'));
assert.ok(by('oeuf').includes('m-pancakes-avoine-banane'));
assert.ok(by('boeuf').includes('m-bowl-boeuf-patate-douce'));
// crème de riz n'est pas un produit laitier, beurre de cacahuète non plus
assert.ok(!blockedBy({ ingredients: [['', 'crème de riz'], ['', 'beurre de cacahuète']] }, ['laitier']).length);
assert.ok(blockedBy({ ingredients: [['', 'beurre']] }, ['laitier']).length);
// lait de coco ≠ lait ; noix de coco ≠ noix
assert.ok(!blockedBy({ ingredients: [['', 'lait de coco']] }, ['laitier', 'fruits-coque']).length);
// aliment perso, insensible aux accents
assert.deepEqual(blockedBy({ ingredients: [['', 'Pépites de chocolat']] }, [], ['pepites']), ['pepites']);
// chaque créneau garde des recettes même avec avocat + poisson exclus
for (const slot of ['gainer', 'breakfast', 'main', 'snack']) {
  assert.ok(RECIPES.filter((r) => r.slot === slot && !blockedBy(r, ['avocat', 'poisson']).length).length >= 3, slot);
}
// lactose / gluten : adaptés, jamais écartés
assert.equal(RECIPES.filter((r) => blockedBy(r, ['lactose', 'gluten']).length).length, 0);
assert.equal(adaptName('lait demi-écrémé', ['lactose']), 'lait demi-écrémé sans lactose');
assert.equal(adaptName('lait de coco', ['lactose']), 'lait de coco');
assert.equal(adaptName('whey isolate vanille', ['lactose']), 'whey isolate vanille');
assert.equal(adaptName('whey chocolat', ['lactose']), 'whey isolate chocolat');
assert.equal(adaptName("flocons d'avoine", ['gluten']), "flocons d'avoine sans gluten");
assert.equal(adaptName('sauce soja', ['gluten']), 'tamari (sauce soja sans gluten)');
assert.equal(adaptName("flocons d'avoine", ['lactose']), "flocons d'avoine");
// aucun ingrédient adapté ne garde un mot à gluten évident
const GLUTEN = /\bblé\b|semoule|pâtes(?! sans)|\bpain\b(?! (de mie )?sans)|bagel(?! sans)|sauce soja(?! sans)|avoine(?!.*sans gluten)/i;
for (const r of RECIPES) for (const [, n] of r.ingredients) assert.ok(!GLUTEN.test(adaptName(n, ['gluten'])), n);
assert.deepEqual(adaptedFor({ ingredients: [['', 'lait'], ['', 'riz']] }, ['lactose', 'gluten']), ['Lactose']);
console.log('foods: OK —', RECIPES.length, 'recettes,', FOODS.length, 'aliments excluables, avocat dans', by('avocat').length);
