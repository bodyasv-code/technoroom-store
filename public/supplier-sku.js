// Compare the literal ERC part number with its legacy XML/Excel spelling.
// The stored SKU still goes to the database unchanged for optimistic locking.
export function normalizeImportSku(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().replace(/^\*+|\*+$/g, '')
    .toUpperCase().replace(/^G&(?:AMP;)+G-/, 'G&G-');
}

// Input URLs have already passed the importer's host and protocol check.
export function ercProductImages(part, urls, source) {
  const sku = normalizeImportSku(part);
  const images = urls.filter(Boolean);
  if (!sku) return images;
  if (!sku.startsWith('G&G-')) {
    if (source === 'xml' || (source === 'xlsx' && !images.length)) {
      images.push('https://www.erc.ua/i/goods/' + encodeURIComponent(sku) + '.jpg');
    }
    return [...new Set(images)];
  }
  // ERC uses a caret only in the image filename, including for combined models.
  const filename = encodeURIComponent(sku.replaceAll('/', '^')) + '.jpg';
  const canonical = 'https://service-fw.erc.ua/i/goods/' + filename;
  const result = new Set();
  for (const image of images) {
    try {
      const url = new URL(image);
      const file = /^(?:\/i\/goods\/)(G&.+)\.jpg$/i.exec(decodeURIComponent(url.pathname));
      if (!file || !/(^|\.)erc\.ua$/i.test(url.hostname)) {
        result.add(image);
      } else if (normalizeImportSku(file[1].replaceAll('^', '/')) === sku) {
        result.add(canonical + url.search);
      }
    } catch { /* Ignore malformed filenames and use the part number below. */ }
  }
  return result.size ? [...result] : [canonical];
}
