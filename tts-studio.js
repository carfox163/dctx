/* =============================================================
 * CreativeLearner · TTS Studio 跳转公共层（tts-studio.js）
 *
 * 从在线静态页一键打开 AALTS-TTS-Studio 控制台，并把当前朗读文稿
 * 通过 URL 参数带过去自动导入。
 *
 * 双通道（云端优先，本地兜底）：
 *   - 云端：https://aalts-tts-studio.app.workbuddy.host（在线即用，Edge 神经语音）
 *           云端网关要求每个请求带 sharecode，跳转链接与控制台内部接口都附带。
 *   - 本地：http://127.0.0.1:8765（本机起了 server.py 时兜底；无 SAPI 云端不可用）
 *
 * 暴露：window.clTtsStudio = { base, ping, open }
 *   ping()           探测云端 /health，不通再探本地；返回 Promise<对象|null>
 *   open(text,title) 带文稿打开控制台；文稿过长则降级复制剪贴板
 * ============================================================= */
(function () {
  "use strict";

  var CLOUD_BASE = "https://aalts-tts-studio.app.workbuddy.host";
  var SHARE_CODE = "XMLV46MOHT";
  var LOCAL_BASE = "http://127.0.0.1:8765";
  var URL_LIMIT = 7000; // 编码后超过该长度则不再走 URL，改剪贴板粘贴

  function healthUrl(base) {
    return base === CLOUD_BASE
      ? base + "/health?sharecode=" + encodeURIComponent(SHARE_CODE)
      : base + "/health";
  }

  function probe(base, cloud) {
    return fetch(healthUrl(base), { method: "GET", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error("bad")); })
      .then(function (health) { return { base: base, cloud: cloud, ok: true, health: health }; });
  }

  function ping() {
    // 先云端，云端不通再本地；都不通返回 null
    return probe(CLOUD_BASE, true)
      .catch(function () { return probe(LOCAL_BASE, false); })
      .catch(function () { return null; });
  }

  function buildUrl(base, text, title) {
    var q = new URLSearchParams();
    q.set("text", text);
    if (title) q.set("title", title);
    q.set("src", location.host);
    if (base === CLOUD_BASE) q.set("sharecode", SHARE_CODE);
    return base + "/?" + q.toString();
  }

  function open(text, title) {
    text = String(text || "").trim();
    if (!text) {
      alert("当前还没有可朗读的文稿，请先生成阅读材料后再发送。");
      return;
    }
    ping().then(function (info) {
      // 都不通时默认走云端（打开页自身会提示连接失败）
      var base = (info && info.base) || CLOUD_BASE;
      var url = buildUrl(base, text, title);

      if (url.length > URL_LIMIT) {
        // 文稿过长：URL 可能被截断，降级为复制剪贴板，由用户在控制台粘贴
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(function () {});
        }
        alert("文稿较长，已复制到剪贴板。\n请在 TTS Studio 控制台按 Ctrl+V 粘贴；若云端/本地服务未启动，页面会提示无法访问。");
        window.open(base + "/", "_blank", "noopener");
        return;
      }
      window.open(url, "_blank", "noopener");
    });
  }

  window.clTtsStudio = { base: CLOUD_BASE, ping: ping, open: open };
})();
