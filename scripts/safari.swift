// 這台 Mac 內建的 Safari 引擎（WebKit，跟 iPad 的 Safari、Capacitor 外殼同一套）：開頁面、跑一段 JS、截圖。
// 不用裝東西，scripts/safari.mjs 第一次用到時才編譯。不留任何瀏覽資料，視窗放在螢幕外面。
//
// 從標準輸入一行讀一個工作（JSON），做完印一行 {"value":…,"errors":[…]}：
//   {"url":"…","w":1024,"h":768,"js":"async 函式的內容，return 的東西就是 value","out":"x.png","clip":[x,y,寬,高],"snap":輸出寬}
// 每一項都可以省略；沒寫 url 就留在目前這一頁。
import AppKit
import WebKit

final class Tool: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  let window: NSWindow, web: WKWebView
  var errors: [String] = [], loaded: (() -> Void)?

  override init() {
    let conf = WKWebViewConfiguration()
    // 不看這台 Mac 自己裝的字型：iPad 上沒有那些字型，而且裝了幾千套時，第一次畫 🌧️ 這種 emoji 會停半秒，不是 App 的問題
    let fonts = conf.preferences
    if fonts.responds(to: Selector(("_setShouldAllowUserInstalledFonts:"))) { fonts.setValue(false, forKey: "shouldAllowUserInstalledFonts") }
    conf.websiteDataStore = .nonPersistent()           // 不留任何資料
    conf.mediaTypesRequiringUserActionForPlayback = []
    let hook = """
      const send = (t) => window.webkit.messageHandlers.log.postMessage(String(t).slice(0, 400));
      window.addEventListener('error', (e) => send(e.message ? e.message + ' ' + (e.filename || '') + ':' + (e.lineno || '') : '抓不到 ' + (e.target?.src || e.target?.href || '')), true);
      window.addEventListener('unhandledrejection', (e) => send('unhandled ' + (e.reason?.stack || e.reason)));
      const old = console.error; console.error = (...a) => { send(a.map((x) => x?.stack || x).join(' ')); old.apply(console, a) };
      """
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1024, height: 768), configuration: conf)
    window = NSWindow(contentRect: NSRect(x: -9000, y: -9000, width: 1024, height: 768), styleMask: [.borderless], backing: .buffered, defer: false)
    super.init()
    conf.userContentController.addUserScript(WKUserScript(source: hook, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    conf.userContentController.add(self, name: "log")
    web.navigationDelegate = self
    // 視窗放在螢幕外面，不要因為「看不到」就把動畫停掉
    if web.responds(to: Selector(("_setWindowOcclusionDetectionEnabled:"))) { web.setValue(false, forKey: "windowOcclusionDetectionEnabled") }
    window.contentView = web
    window.orderFrontRegardless()
  }

  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { errors.append("\(m.body)") }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) { let f = loaded; loaded = nil; f?() }
  func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { errors.append("載入失敗 \(e.localizedDescription)"); let f = loaded; loaded = nil; f?() }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { errors.append("載入失敗 \(e.localizedDescription)"); let f = loaded; loaded = nil; f?() }

  @MainActor func run(_ job: [String: Any]) async {
    errors = []
    if let w = job["w"] as? Double, let h = job["h"] as? Double {
      window.setContentSize(NSSize(width: w, height: h)); web.frame = NSRect(x: 0, y: 0, width: w, height: h)
    }
    if let s = job["url"] as? String, let url = URL(string: s) {
      await withCheckedContinuation { (go: CheckedContinuation<Void, Never>) in loaded = { go.resume() }; web.load(URLRequest(url: url)) }
    }
    var value: Any = NSNull()
    if let js = job["js"] as? String {
      do { value = try await web.callAsyncJavaScript(js, arguments: [:], in: nil, contentWorld: .page) ?? NSNull() } catch { errors.append("js：\((error as NSError).userInfo["WKJavaScriptExceptionMessage"] ?? error.localizedDescription)") }
    }
    if let out = job["out"] as? String {
      let conf = WKSnapshotConfiguration()
      if let clip = job["clip"] as? [Double], clip.count == 4 { conf.rect = NSRect(x: clip[0], y: clip[1], width: clip[2], height: clip[3]) }
      if let width = job["snap"] as? Double { conf.snapshotWidth = NSNumber(value: width) }
      do {
        let image = try await web.takeSnapshot(configuration: conf)
        if let tiff = image.tiffRepresentation, let bits = NSBitmapImageRep(data: tiff), let png = bits.representation(using: .png, properties: [:]) { try png.write(to: URL(fileURLWithPath: out)) }
      } catch { errors.append("截圖失敗 \(error.localizedDescription)") }
    }
    let line = try? JSONSerialization.data(withJSONObject: ["value": value, "errors": errors], options: [.fragmentsAllowed])
    print(String(data: line ?? Data("{\"value\":null,\"errors\":[\"回傳值轉不成 JSON\"]}".utf8), encoding: .utf8)!); fflush(stdout)
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)                   // 不出現在 Dock、不搶焦點
let tool = Tool()
Task { @MainActor in
  for try await line in FileHandle.standardInput.bytes.lines {
    guard let job = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any] else { print("{\"value\":null,\"errors\":[\"工作不是 JSON\"]}"); fflush(stdout); continue }
    await tool.run(job)
  }
  exit(0)
}
app.run()
