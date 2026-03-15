export const formatDateValue = (value?: string) => {
  if (!value) return '';
  return value.replaceAll('-', '.');
};

export const buildDateRange = (startDate?: string, endDate?: string, fallback?: string) => {
  if (!startDate && !endDate) return fallback || '';
  const start = formatDateValue(startDate) || '至今前';
  const end = formatDateValue(endDate) || '至今';
  return `${start} - ${end}`;
};

export const buildSingleDate = (exactDate?: string, fallback?: string) => {
  if (exactDate) return formatDateValue(exactDate);
  return fallback || '';
};
