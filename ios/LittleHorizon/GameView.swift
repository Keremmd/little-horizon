import SwiftUI
import UIKit
import WebKit
import StoreKit
#if canImport(GoogleMobileAds)
import GoogleMobileAds
#endif
#if canImport(UserMessagingPlatform)
import UserMessagingPlatform
#endif
#if canImport(WidgetKit)
import WidgetKit
#endif

/// Shared with the home-screen widget through the app group.
enum WidgetStore {
    static let group = "group.com.littlehorizon.game"
    static let key = "widget.v1"

    static func write(_ json: [String: Any]) {
        guard let defaults = UserDefaults(suiteName: group),
              let data = try? JSONSerialization.data(withJSONObject: json) else { return }
        defaults.set(data, forKey: key)
    }

    /// Postcard pictures of the city (JPEG data URLs from the game) for the postcard widgets.
    static func writeImage(_ dataURL: String, name: String) {
        guard let base = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group),
              let comma = dataURL.firstIndex(of: ","),
              let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])) else { return }
        try? data.write(to: base.appendingPathComponent(name), options: .atomic)
    }
}

/// Bridges the offline web game to native storage and haptics.
/// Every scenario has its own save file; a small meta file remembers the last slot and finished scenarios.
final class GameBridge: NSObject, WKScriptMessageHandler {
    static let shared = GameBridge()
    weak var webView: WKWebView?

    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let selection = UISelectionFeedbackGenerator()
    private let io = DispatchQueue(label: "littlehorizon.save", qos: .utility)
    private var lastWidgetReload = Date.distantPast

    private var dir: URL {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }

    /// Slot names come from the game ("main", "island", …); keep them file-name safe.
    private func safe(_ slot: String) -> String {
        let s = slot.lowercased().filter { $0.isLetter || $0.isNumber }
        return s.isEmpty ? "main" : String(s.prefix(24))
    }

    private func saveURL(_ slot: String) -> URL {
        let s = safe(slot)
        // the main slot keeps the original file name so older saves load unchanged
        return dir.appendingPathComponent(s == "main" ? "littlehorizon-save.json" : "littlehorizon-save-\(s).json")
    }

    private var metaURL: URL { dir.appendingPathComponent("littlehorizon-meta.json") }

    private func read(_ url: URL) -> String? {
        guard let s = try? String(contentsOf: url, encoding: .utf8), !s.isEmpty else { return nil }
        return s
    }

    /// All slot saves found on disk, keyed by slot name.
    func loadSaves() -> [String: String] {
        var out: [String: String] = [:]
        if let main = read(saveURL("main")) { out["main"] = main }
        let files = (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? []
        for f in files where f.hasPrefix("littlehorizon-save-") && f.hasSuffix(".json") {
            let slot = String(f.dropFirst("littlehorizon-save-".count).dropLast(".json".count))
            if let s = read(dir.appendingPathComponent(f)) { out[slot] = s }
        }
        return out
    }

    func loadMeta() -> String? { read(metaURL) }

    private func write(_ s: String, to url: URL) {
        io.async {
            if s.isEmpty { try? FileManager.default.removeItem(at: url) }
            else { try? s.write(to: url, atomically: true, encoding: .utf8) }
        }
    }

    private func updateWidget(from save: String) {
        guard let data = save.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let w = obj["widget"] as? [String: Any] else { return }
        WidgetStore.write(w)
        // WidgetKit budgets reloads; the game autosaves often, so refresh the widget at most every few minutes
        if Date().timeIntervalSince(lastWidgetReload) > 240 {
            lastWidgetReload = Date()
            #if canImport(WidgetKit)
            WidgetCenter.shared.reloadAllTimelines()
            #endif
        }
    }

    func forceWidgetReload() {
        lastWidgetReload = .distantPast
        #if canImport(WidgetKit)
        WidgetCenter.shared.reloadAllTimelines()
        #endif
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        switch type {
        case "save":
            guard let data = body["data"] as? String else { return }
            let slot = body["slot"] as? String ?? "main"
            write(data, to: saveURL(slot))
            if !data.isEmpty { updateWidget(from: data) }
        case "meta":
            if let data = body["data"] as? String { write(data, to: metaURL) }
        case "snap":
            let wide = body["wide"] as? String, square = body["square"] as? String
            io.async {
                if let w = wide { WidgetStore.writeImage(w, name: "postcard-wide.jpg") }
                if let q = square { WidgetStore.writeImage(q, name: "postcard-square.jpg") }
                DispatchQueue.main.async { self.forceWidgetReload() }
            }
        case "open":
            // only web and mail links leave the app (About page: support, privacy, GitHub, mail)
            guard let str = body["url"] as? String, let url = URL(string: str),
                  ["https", "mailto"].contains(url.scheme?.lowercased() ?? "") else { return }
            DispatchQueue.main.async { UIApplication.shared.open(url) }
        case "review":
            DispatchQueue.main.async {
                if let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene {
                    AppStore.requestReview(in: scene)
                }
            }
        case "iap.ready":
            Task { @MainActor in IAPStore.shared.start() }
        case "iap.products":
            let ids = body["ids"] as? [String] ?? []
            Task { @MainActor in IAPStore.shared.load(ids) }
        case "iap.buy":
            guard let id = body["id"] as? String else { return }
            Task { @MainActor in IAPStore.shared.buy(id) }
        case "iap.finish":
            guard let tx = body["tx"] as? String else { return }
            Task { @MainActor in IAPStore.shared.finish(tx) }
        case "iap.restore":
            Task { @MainActor in IAPStore.shared.restore() }
        case "ads.load":
            Task { @MainActor in RewardedAds.shared.load() }
        case "ads.show":
            Task { @MainActor in RewardedAds.shared.show() }
        case "ads.privacy":
            Task { @MainActor in RewardedAds.shared.privacyOptions() }
        case "haptic":
            switch body["style"] as? String ?? "light" {
            case "medium": medium.impactOccurred()
            case "heavy": heavy.impactOccurred()
            case "selection": selection.selectionChanged()
            default: light.impactOccurred()
            }
        default:
            break
        }
    }

    /// Leaving the app: ask the page to save, and keep the app awake a moment so the file is written
    /// before iOS suspends it.
    func flushSave() {
        var task = UIBackgroundTaskIdentifier.invalid
        task = UIApplication.shared.beginBackgroundTask(withName: "save") {
            UIApplication.shared.endBackgroundTask(task); task = .invalid
        }
        webView?.evaluateJavaScript("window.LH && LH.game && LH.game.save && LH.game.save(); window.LH && LH.widgetSnap && LH.widgetSnap();") { [weak self] _, _ in
            // give the save message a moment to arrive, wait for the write queue, then let iOS suspend
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
                self?.io.async {
                    DispatchQueue.main.async { if task != .invalid { UIApplication.shared.endBackgroundTask(task); task = .invalid } }
                }
            }
        }
    }

    /// Waits until every queued save has been written.
    func drainWrites() { io.sync {} }

    /// littlehorizon://daily, ://goal, ://economy, ://memories or ://city from a widget tap.
    /// The game keeps the link until a city is open; retry while the page is still loading.
    func open(_ url: URL) {
        guard url.scheme == "littlehorizon" else { return }
        let target = (url.host ?? "city").filter { $0.isLetter }
        deliver(target, tries: 12)
    }

    private func deliver(_ target: String, tries: Int) {
        let js = "(window.LH && LH.ui && LH.ui.deepLink) ? (window.__LH_LINK__ = '\(target)', LH.ui.deepLink('\(target)'), 1) : 0"
        webView?.evaluateJavaScript(js) { [weak self] result, _ in
            if (result as? Int) != 1, tries > 0 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self?.deliver(target, tries: tries - 1) }
            }
        }
    }
}

/// In-app purchases with StoreKit 2: four consumable gold packs and the non-consumable Founder Pack.
/// The page (web/js/store.js) decides what a product gives. This side buys, verifies and reports transactions,
/// and finishes a transaction only after the page has credited it and saved, so nothing is lost if the app is
/// killed in between: unfinished transactions are reported again at the next launch and the page skips ids it
/// has already credited.
@MainActor
final class IAPStore {
    static let shared = IAPStore()
    private var products: [String: Product] = [:]
    private var waiting: [UInt64: StoreKit.Transaction] = [:]
    private var updates: Task<Void, Never>?

    /// The page is loaded: listen for transactions (Ask to Buy approvals, purchases made on another device,
    /// refunds), report unfinished ones, then the non-consumables this Apple ID owns.
    func start() {
        if updates == nil {
            updates = Task { [weak self] in
                for await result in StoreKit.Transaction.updates { await self?.report(result, restored: false) }
            }
        }
        Task {
            for await result in StoreKit.Transaction.unfinished { await report(result, restored: false) }
            await sendEntitlements(restoring: false)
        }
    }

    func load(_ ids: [String]) {
        Task {
            let list = (try? await Product.products(for: ids)) ?? []
            for p in list { products[p.id] = p }
            call("LH.iap.onProducts", list.map { ["id": $0.id, "price": $0.displayPrice] })
        }
    }

    func buy(_ id: String) {
        Task {
            guard let product = products[id] else { result(id, "fail"); return }
            do {
                switch try await product.purchase() {
                case .success(let verification):
                    if case .verified = verification {
                        await report(verification, restored: false)
                        result(id, "ok")
                    } else {
                        result(id, "fail")
                    }
                case .userCancelled: result(id, "cancel")
                case .pending: result(id, "pending")
                @unknown default: result(id, "fail")
                }
            } catch {
                result(id, "fail")
            }
        }
    }

    /// The page has credited and saved this transaction.
    func finish(_ tx: String) {
        guard let id = UInt64(tx), let t = waiting.removeValue(forKey: id) else { return }
        Task { await t.finish() }
    }

    func restore() {
        Task {
            try? await AppStore.sync()
            await sendEntitlements(restoring: true)
        }
    }

    private func report(_ result: VerificationResult<StoreKit.Transaction>, restored: Bool) async {
        guard case .verified(let t) = result else { return } // never credit a transaction that fails verification
        if t.revocationDate != nil { await t.finish(); return }
        if waiting[t.id] != nil { return }
        waiting[t.id] = t
        call("LH.iap.deliver", t.productID, String(t.id), restored)
    }

    private func sendEntitlements(restoring: Bool) async {
        var ids: [String] = []
        for await r in StoreKit.Transaction.currentEntitlements {
            if case .verified(let t) = r, t.revocationDate == nil { ids.append(t.productID) }
        }
        call("LH.iap.entitled", ids, restoring)
    }

    private func result(_ id: String, _ status: String) { call("LH.iap.onResult", id, status) }

    private func call(_ fn: String, _ args: Any...) {
        let list = args.compactMap { jsLiteral($0) }
        guard list.count == args.count else { return }
        let js = "window.LH && LH.iap && \(fn)(\(list.joined(separator: ",")))"
        GameBridge.shared.webView?.evaluateJavaScript(js, completionHandler: nil)
    }
}

/// Rewarded video ads (Google AdMob) for the shop's "watch 3 ads, earn gold" card.
/// The page (web/js/ads.js) counts the ads and pays the gold; this side only loads and shows one ad at a time
/// and reports back: LH.ads.onState("ready" | "fail") and LH.ads.onDone(earned).
/// The app and ad unit ids are in Info.plist (GADApplicationIdentifier, LHRewardedAdUnitID); they are Google's
/// public test ids until the real AdMob ids are filled in.
@MainActor
final class RewardedAds: NSObject {
    static let shared = RewardedAds()
    private var started = false
    private var loading = false
    private var earned = false
    #if canImport(GoogleMobileAds)
    private var ad: RewardedAd?
    #endif

    private var unitID: String { Bundle.main.object(forInfoDictionaryKey: "LHRewardedAdUnitID") as? String ?? "" }

    func load() {
        #if canImport(GoogleMobileAds)
        if ad != nil { state("ready"); return }
        if loading || unitID.isEmpty { if unitID.isEmpty { state("fail") }; return }
        loading = true
        Task {
            // Google's consent form first, where the law asks for one (EEA, UK, Switzerland); elsewhere it is skipped
            await gatherConsent()
            #if canImport(UserMessagingPlatform)
            if !ConsentInformation.shared.canRequestAds { loading = false; state("fail"); return }
            #endif
            if !started { started = true; _ = await MobileAds.shared.start() }
            do {
                let next = try await RewardedAd.load(with: unitID, request: Request())
                next.fullScreenContentDelegate = self
                ad = next
                loading = false
                state("ready")
            } catch {
                loading = false
                state("fail")
            }
        }
        #else
        state("fail")
        #endif
    }

    func show() {
        #if canImport(GoogleMobileAds)
        guard let ad = ad, let root = topController() else { done(false); load(); return }
        earned = false
        ad.present(from: root) { [weak self] in self?.earned = true }
        #else
        done(false)
        #endif
    }

    private var consentDone = false
    private func gatherConsent() async {
        #if canImport(UserMessagingPlatform)
        if consentDone { return }
        consentDone = true
        let info = ConsentInformation.shared
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            info.requestConsentInfoUpdate(with: RequestParameters()) { _ in c.resume() }
        }
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            ConsentForm.loadAndPresentIfRequired(from: topController()) { _ in c.resume() }
        }
        // the page shows "Ad privacy options" in Settings only where a way back to the form is required
        call("LH.ads.onPrivacy", info.privacyOptionsRequirementStatus == .required)
        #endif
    }

    /// Settings › Ad privacy options: the consent form again, so the choice can be changed.
    func privacyOptions() {
        #if canImport(UserMessagingPlatform)
        ConsentForm.presentPrivacyOptionsForm(from: topController()) { _ in }
        #endif
    }

    private func topController() -> UIViewController? {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState == .foregroundActive }
        var vc = scene?.windows.first { $0.isKeyWindow }?.rootViewController
        while let next = vc?.presentedViewController { vc = next }
        return vc
    }

    private func state(_ s: String) { call("LH.ads.onState", s) }
    private func done(_ ok: Bool) { call("LH.ads.onDone", ok) }

    private func call(_ fn: String, _ arg: Any) {
        guard let lit = jsLiteral(arg) else { return }
        GameBridge.shared.webView?.evaluateJavaScript("window.LH && LH.ads && \(fn)(\(lit))", completionHandler: nil)
    }
}

#if canImport(GoogleMobileAds)
extension RewardedAds: FullScreenContentDelegate {
    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) {
        self.ad = nil
        done(earned)
        load() // have the next one ready
    }

    func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) {
        self.ad = nil
        done(false)
        load()
    }
}
#endif

/// Avoids a retain cycle between WKUserContentController and the bridge.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}

/// Encodes a Swift value as a JavaScript literal.
private func jsLiteral(_ value: Any) -> String? {
    guard let data = try? JSONSerialization.data(withJSONObject: [value]),
          var s = String(data: data, encoding: .utf8) else { return nil }
    s.removeFirst(); s.removeLast() // strip [ ]
    return s
}

/// Reloads the page if iOS stops the web content process (memory pressure, long time in the background).
/// Without this the screen stays blank. The saves on disk are read again first, so the page never starts
/// from the saves it was first opened with.
final class WebKeeper: NSObject, WKNavigationDelegate {
    static let shared = WebKeeper()
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        GameBridge.shared.drainWrites()
        let content = webView.configuration.userContentController
        content.removeAllUserScripts()
        content.addUserScript(GameView.bootScript())
        if let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") {
            webView.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }
    }
}

struct GameView: UIViewRepresentable {
    /// Saves, meta and the version, handed to the page before its scripts run.
    static func bootScript() -> WKUserScript {
        var boot = "window.__LH_NATIVE__ = true;"
        let info = Bundle.main.infoDictionary ?? [:]
        let version = "\(info["CFBundleShortVersionString"] as? String ?? "1.0") (\(info["CFBundleVersion"] as? String ?? "1"))"
        if let lit = jsLiteral(version) { boot += "window.__LH_VERSION__ = \(lit);" }
        // The phone's language for this app (Settings › Little Horizon › Language wins, then the
        // device language list). Turkish phones start the game in Turkish, every other one in English.
        let pref = (Bundle.main.preferredLocalizations.first ?? Locale.preferredLanguages.first ?? "en").lowercased()
        let devLang = pref.hasPrefix("tr") ? "tr" : "en"
        boot += "window.__LH_DEVICE_LANG__ = '\(devLang)';"
        let saves = GameBridge.shared.loadSaves()
        if let lit = jsLiteral(saves) { boot += "window.__LH_SAVES__ = \(lit);" }
        if let main = saves["main"], let lit = jsLiteral(main) { boot += "window.__LH_SAVE__ = \(lit);" }
        if let meta = GameBridge.shared.loadMeta(), let lit = jsLiteral(meta) { boot += "window.__LH_META__ = \(lit);" }
        return WKUserScript(source: boot, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsInlineMediaPlayback = true

        let content = WKUserContentController()
        content.add(WeakHandler(GameBridge.shared), name: "lh")
        content.addUserScript(GameView.bootScript())
        config.userContentController = content

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.557, green: 0.737, blue: 0.796, alpha: 1)
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        web.navigationDelegate = WebKeeper.shared
        GameBridge.shared.webView = web

        if let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") {
            web.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
