export const config = { ALLOW_DATE_OVERRIDE: false };

export function getToday() {
  const override = new URLSearchParams(location.search).get("today");
  if (config.ALLOW_DATE_OVERRIDE && override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
    return override;
  }
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isPreviewMode() {
  return getToday() < "2026-12-01";
}

export function canOpenDate(date) {
  const today = getToday();
  return today < "2026-12-01" || today >= date;
}
