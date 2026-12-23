export function shortCount(n) {
  if (n == null) return "–";
  if (n < 1000) return String(n);
  if (n < 999950) return (n / 1000).toFixed(1) + "K";
  return (n / 1000000).toFixed(1) + "M";
}

export function totalCount(base, fresh) {
  return Math.max(0, Math.trunc(Number(base) || 0)) + Math.max(0, Number(fresh) || 0);
}

// เรียงครบทุกเรื่องก่อนตัด 10 อันดับ หากเท่ากันให้เรื่องใหม่กว่าขึ้นก่อน
export function ranked(items, key) {
  if (key === "latest") return items.slice();
  return items.filter(item => item[key] > 0)
    .sort((a,b) => b[key] - a[key]).slice(0,10);
}
