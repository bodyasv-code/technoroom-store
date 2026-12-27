const plural = new Intl.PluralRules('uk-UA');
export function catalogCountLabel(count) {
  const form = plural.select(count);
  return count + ' ' + (form === 'one' ? 'товар' : form === 'few' ? 'товари' : 'товарів');
}

export function catalogResultState({count = 0, loading = false, error = false} = {}) {
  if (loading) return count > 0 ? 'loading-results' : 'loading';
  if (error) return count > 0 ? 'partial-results' : 'error';
  return count > 0 ? 'results' : 'empty';
}
