export type ProductKind = 'Refill' | 'New Cylinder' | 'Accessories' | 'Kitchen & Home' | 'Other';

export const PRODUCT_KINDS: ProductKind[] = ['Refill', 'New Cylinder', 'Accessories', 'Kitchen & Home'];

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

/**
 * The API does not send a reliable product category, so classify from the
 * product's own name / category / description text.
 */
export function classifyProduct(input: { name?: string; category?: string; description?: string }): ProductKind {
  const text = `${input.name || ''} ${input.category || ''} ${input.description || ''}`.toLowerCase();

  if (has(text, ['refill', 'top up', 'top-up'])) return 'Refill';
  if (has(text, ['regulator', 'hose', 'burner', 'stove', 'cooker', 'grill', 'valve', 'clip', 'accessor', 'lighter', 'adapter', 'adaptor'])) return 'Accessories';
  if (has(text, ['kitchen', 'home', 'pot', 'pan', 'sufuria', 'kettle', 'utensil', 'cookware', 'essential'])) return 'Kitchen & Home';
  if (has(text, ['new cylinder', 'empty cylinder', 'cylinder', 'lpg', 'gas', 'kg'])) return 'New Cylinder';
  return 'Other';
}
