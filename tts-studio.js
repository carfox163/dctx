/* =============================================================
 * CreativeLearner · 本地 TTS Studio 跳转公共层（tts-studio.js）
 *
 * 作用：从在线静态页一键跳转到本机运行的 AALTS-TTS-Studio 控制台，
 *      并把当前朗读文稿通过 URL 参数带过去自动导入。
 *
 * 前提：用户本机已启动 server.py（默认 http://127.0.0.1:8765）。
 *      服务未启动时，打开的标签页会显示无法访问，不影响原页面。
 *
 * 暴露：window.clTtsStudio = { base, ping, open }
 *   ping()           探测 /health，返回 Promise<对象|null>
 *   open(text,title) 带文稿打开控制台；文稿过长则降级复制剪贴板
 * ============================================================= */
(function () {
  "use strict";

  var BASE = (window.AALTS_TTS_BASE || "http://127.0.0.1:8765").replace(/\/+$/, "");
  var URL_LIMIT = 7000; // 编码后超过该长度则不再走 URL，改剪贴板粘贴

  function ping() {
    return fetch(BASE + "/health", { method: "GET", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("bad")); })
      .catch(function () { return null; });
  }

  function open(text, title) {
    text = String(text || "").trim();
    if (!text) {
      alert("当前还没有可朗读的文稿，请先生成阅读材料后再发送。");
      return;
    }
    var q = new URLSearchParams();
    q.set("text", text);
    if (title) q.set("title", title);
    q.set("src", location.host);
    var url = BASE + "/?" + q.toString();

    if (url.length > URL_LIMIT) {
      // 文稿过长：URL 可能被截断，降级为复制剪贴板，由用户在控制台粘贴
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(function () {});
      }
      alert("文稿较长，已复制到剪贴板。\n请在 TTS Studio 控制台按 Ctrl+V 粘贴；若页面未打开，请先启动本地 TTS Studio。");
      window.open(BASE + "/", "_blank", "noopener");
      return;
    }
    window.open(url, "_blank", "noopener");
    // 静默探测一次：服务未起不打扰用户（打开页自身会提示连接失败）
    ping();
  }

  window.clTtsStudio = { base: BASE, ping: ping, open: open };
})();
