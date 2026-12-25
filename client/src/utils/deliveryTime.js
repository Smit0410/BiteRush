export const DEFAULT_DELIVERY_TIME = '30-40 mins';

export const formatDeliveryTime = (value) => {
  const raw = String(value ?? '').trim();
  if (!raw) return DEFAULT_DELIVERY_TIME;
  const withoutSuffix = raw.replace(/\s*mins?\.?\s*$/i, '').trim();
  return `${withoutSuffix || '30-40'} mins`;
};
