// Standalone HTML avoids the public Next root layout (ads, analytics, bridges).
// No external resources or client-side script. This is not a real-data renderer.
export const privatePreviewHeaders = Object.freeze({
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; object-src 'none'",
});
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);
const show = value => value === null ? "未取得" : escapeHtml(value);

export function renderSyntheticProgram(program) {
  if (program.synthetic !== true || program.entries.length !== 6) throw new Error("HOLD_PREVIEW");
  const e = escapeHtml;
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><link rel="icon" href="data:,">
<title>管理者限定・出走表表示検証</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eef2f6;color:#172535;font-family:system-ui,sans-serif}
main{max-width:780px;margin:32px auto;padding:16px}h1{font-size:1.5rem;margin:0 0 12px}
.notice{padding:12px;background:#fff3d6;border-radius:8px;color:#69440a;line-height:1.5}
section{margin-top:16px;background:#fff;border-radius:12px;padding:16px;box-shadow:0 1px 4px #17253518}
h2{font-size:1.15rem;margin:0 0 8px}p{line-height:1.5}table{width:100%;border-collapse:collapse;text-align:left}
th,td{padding:12px 8px;border-bottom:1px solid #dce3eb}thead{font-size:.82rem;color:#526476}
tbody th{font-size:1.1rem;text-align:center}.missing{color:#637181}caption{text-align:left;margin:8px 0;font-size:.85rem;color:#526476}
@media(max-width:480px){main{margin:8px auto;padding:10px}section{padding:10px}th,td{padding:10px 5px;font-size:.83rem}h1{font-size:1.25rem}}
</style></head><body><main>
<h1>管理者限定・出走表表示検証</h1>
<p class="notice">合成データのみ・実開催ではありません。実選手、実BRDB取得、実DB保存は含みません。</p>
<section><h2>蒲郡 ${e(program.course_code === 7 ? "07" : program.course_code)}・${e(program.race_no)}R</h2>
<p>検証日：${e(program.race_date)}　締切：${show(program.closingTime)}</p>
<table><caption>合成Shift-JIS CSV → 6艇整合確認済み（非公開）</caption>
<thead><tr><th scope="col">艇番</th><th scope="col">登録番号</th><th scope="col">選手名</th><th scope="col">展示タイム</th></tr></thead>
<tbody>${program.entries.map(row => `<tr><th scope="row">${e(row.boat)}</th><td>${e(row.registration)}</td><td>${e(row.name)}</td><td class="missing">${show(row.exhibition)}</td></tr>`).join("")}</tbody></table>
<p>取得元：固定合成CSV ／ 選手名：架空固定参照 ／ 実データの取得元は未確定</p>
</section></main></body></html>`;
}
