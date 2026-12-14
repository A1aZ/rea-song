import AppKit
import CoreMotion
import WebKit

// Bundle preferences follow the language selected for this app in macOS.
private func localized(_ key: String) -> String {
    Bundle.main.localizedString(forKey: key, value: nil, table: nil)
}

private enum MotionState: String {
    case waiting, tracking, reconnecting, denied, unavailable, off
}

// All state, including the CMHeadphoneMotionManager delegate, runs on the main
// thread. Poll the latest sample instead of building a backlog of motion events.
@MainActor
private final class Headphones: NSObject, CMHeadphoneMotionManagerDelegate {
    weak var page: WKWebView?
    private var manager: CMHeadphoneMotionManager?
    private var timer: Timer?
    private var neutral: (yaw: Double, pitch: Double)?
    private var lastSample = 0.0
    private var lastArrival = 0.0
    private var waitStart = 0.0
    private var nextPermissionCheck = 0.0
    private var retried = false
    private var inFlight = false
    private var state = MotionState.off
    private let verifying = CommandLine.arguments.contains("--verify-headphones")
    private var verifiedTurn = false
    private func report(_ event: String) {
        if verifying { FileHandle.standardOutput.write(Data((event + "\n").utf8)) }
    }
    private var now: Double { ProcessInfo.processInfo.systemUptime }

    private var denied: Bool {
        switch CMHeadphoneMotionManager.authorizationStatus() {
        case .denied, .restricted: return true
        default: return false
        }
    }

    func start() {
        guard manager == nil else { return }
        guard !denied else { send(.denied); return }
        let sensor = CMHeadphoneMotionManager()
        guard sensor.isDeviceMotionAvailable else { send(.unavailable); return }
        manager = sensor
        sensor.delegate = self
        waitStart = now
        nextPermissionCheck = waitStart + 0.3
        lastSample = -1
        verifiedTurn = false
        retried = false
        lastArrival = 0
        send(.waiting)
        sensor.startDeviceMotionUpdates()
        let poll = Timer(timeInterval: 1.0 / 60, target: self, selector: #selector(tick), userInfo: nil, repeats: true)
        timer = poll
        RunLoop.main.add(poll, forMode: .common)
    }

    func stopIfActive() {
        if manager != nil { stop() }
    }

    func recenter() {
        guard manager != nil else { return }
        neutral = nil
        send(.waiting)
    }

    func stop(_ result: MotionState = .off) {
        timer?.invalidate()
        timer = nil
        manager?.delegate = nil
        manager?.stopDeviceMotionUpdates()
        manager = nil
        neutral = nil
        send(result)
    }

    nonisolated func headphoneMotionManagerDidDisconnect(_ manager: CMHeadphoneMotionManager) {
        let id = ObjectIdentifier(manager)
        DispatchQueue.main.async { [weak self] in
            guard let self, let active = self.manager, ObjectIdentifier(active) == id else { return }
            self.stop(self.denied ? .denied : .unavailable)
        }
    }

    @objc private func tick() {
        guard let sensor = manager else { return }
        let t = now
        if t >= nextPermissionCheck {
            if denied { stop(.denied); return }
            nextPermissionCheck = t + 0.3
        }
        guard let sample = sensor.deviceMotion,
              sample.timestamp > lastSample,
              sample.attitude.yaw.isFinite, sample.attitude.pitch.isFinite else {
            if lastArrival > 0 {
                let silence = t - lastArrival
                // A late Bluetooth packet is not a disconnect. Hold the last
                // pose, mark it stale, then retry one authorized stream once.
                if silence > 8 {
                    stop(.unavailable)
                } else if silence > 2.5 && !retried && sensor.isDeviceMotionAvailable &&
                          CMHeadphoneMotionManager.authorizationStatus() == .authorized {
                    retried = true
                    sensor.stopDeviceMotionUpdates()
                    neutral = nil
                    lastSample = -1
                    send(.waiting)
                    sensor.startDeviceMotionUpdates()
                } else if silence > 0.8 && state == .tracking {
                    send(.reconnecting)
                }
            } else if t - waitStart > 8 {
                // Leave time to respond to the system consent dialog.
                let pending = CMHeadphoneMotionManager.authorizationStatus() == .notDetermined
                if t - waitStart > (pending ? 90 : 8) { stop(.unavailable) }
            }
            return
        }
        // Require consecutive unique samples. Bluetooth and host clocks may have different epochs.
        if lastSample < 0 { lastSample = sample.timestamp; return }
        lastSample = sample.timestamp
        lastArrival = t
        retried = false
        let attitude = sample.attitude
        let zero = neutral ?? (yaw: attitude.yaw, pitch: attitude.pitch)
        neutral = zero
        // Core Motion yaw is counterclockwise. The stage uses positive right,
        // positive up. Wrap around north without introducing a full rotation.
        let yaw = zero.yaw - attitude.yaw
        let pitch = max(-Double.pi / 2, min(Double.pi / 2, attitude.pitch - zero.pitch))
        send(.tracking, atan2(sin(yaw), cos(yaw)), pitch)
    }

    private func send(_ next: MotionState, _ yaw: Double = 0, _ pitch: Double = 0) {
        guard let page else { return }
        if next == .tracking && inFlight { return }
        if state != next { report("Motion state " + next.rawValue) }
        state = next
        if next == .tracking { inFlight = true }
        // Values are finite numbers and a fixed internal enum. No content from
        // the web view or external input is interpolated as JavaScript.
        page.evaluateJavaScript("window.reaMotion?.('\(next.rawValue)', \(yaw), \(pitch))") { [weak self] result, error in
            guard let self else { return }
            if next == .tracking {
                self.inFlight = false
                if self.verifying && !self.verifiedTurn && abs(yaw) > 0.10 && error == nil && (result as? Bool) == true {
                    self.report("PASS · live turn reached the playing HRTF renderer")
                    self.verifiedTurn = true
                }
            }
            if let error { self.report("Page error " + error.localizedDescription) }
        }
    }
}

@MainActor
private final class Player: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private let test = CommandLine.arguments.dropFirst().contains("--self-test")
    private let headphones = Headphones()
    private let page = Bundle.main.url(forResource: "index", withExtension: "html")?.resolvingSymlinksInPath()
    private var window: NSWindow?
    private var browser: WKWebView?
    private var rulesDirectory: URL?

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard page != nil else { fail(localized("error.missingPage")); return }
        NSApp.appearance = NSAppearance(named: .aqua)
        if test {
            DispatchQueue.main.asyncAfter(deadline: .now() + 180) { [weak self] in self?.fail("Self-test timed out") }
        } else {
            let menu = NSMenu()
            let appMenu = NSMenu()
            appMenu.addItem(withTitle: localized("menu.close"), action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
            appMenu.addItem(withTitle: localized("menu.quit"), action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
            let rootItem = NSMenuItem()
            rootItem.submenu = appMenu
            menu.addItem(rootItem)
            NSApp.mainMenu = menu
        }

        // The single-file player needs no remote subresources, including when
        // repackaged with a different song. Keep the compiled rules ephemeral.
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        do { try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false) }
        catch { fail(error.localizedDescription); return }
        rulesDirectory = directory
        let rules = #"""
        [
          {"trigger":{"url-filter":".*"},"action":{"type":"block"}},
          {"trigger":{"url-filter":"^file:"},"action":{"type":"ignore-previous-rules"}},
          {"trigger":{"url-filter":"^data:"},"action":{"type":"ignore-previous-rules"}},
          {"trigger":{"url-filter":"^blob:"},"action":{"type":"ignore-previous-rules"}}
        ]
        """#
        WKContentRuleListStore(url: directory).compileContentRuleList(forIdentifier: "LocalOnly", encodedContentRuleList: rules) { [weak self] list, error in
            guard let self else { return }
            guard let list else { self.fail(error?.localizedDescription ?? localized("error.offline")); return }
            self.open(list)
        }
    }

    private func open(_ list: WKContentRuleList) {
        guard let page else { return }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.mediaTypesRequiringUserActionForPlayback = test ? [] : .all
        config.userContentController.add(list)
        config.userContentController.add(self, name: "headphone")
        if test {
            config.userContentController.addUserScript(WKUserScript(source: "window.__reaNativeSelfTest=true", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        let view = WKWebView(frame: .zero, configuration: config)
        browser = view
        view.navigationDelegate = self
        view.underPageBackgroundColor = .black
        headphones.page = view

        let frame = NSRect(x: 0, y: 0, width: 1280, height: 840)
        let panel = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window = panel
        panel.title = "REA-SONG"
        panel.contentMinSize = NSSize(width: 780, height: 550)
        panel.isReleasedWhenClosed = false
        panel.contentView = view
        panel.center()
        if test {
            panel.ignoresMouseEvents = true
            panel.alphaValue = 0
            panel.orderBack(nil)
        } else {
            panel.makeKeyAndOrderFront(nil)
            NSApp.activate()
        }
        view.loadFileURL(page, allowingReadAccessTo: page)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let local = action.targetFrame?.isMainFrame == true && action.request.url == page
        decisionHandler(local ? .allow : .cancel)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.webView === browser, message.frameInfo.isMainFrame, message.frameInfo.request.url == page,
              message.name == "headphone", let command = message.body as? String else { return }
        switch command {
        case "start" where !test: headphones.start()
        case "stop": headphones.stop()
        case "recenter" where !test: headphones.recenter()
        default: break
        }
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        headphones.stopIfActive()
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if let title = webView.title, !title.isEmpty { window?.title = title }
        guard test else { return }
        webView.callAsyncJavaScript("return await window.reaSmoke();", arguments: [:], in: nil, in: .page) { [weak self] result in
            switch result {
            case .success(let text as String):
                print(text)
                self?.cleanup()
                let report = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any]
                exit(report?["ok"] as? Bool == true ? 0 : 1)
            case .success: self?.fail("reaSmoke must resolve to a string")
            case .failure(let error): self?.fail(String(describing: error))
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fail(error.localizedDescription)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        fail(error.localizedDescription)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { fail(localized("error.terminated")) }

    private func fail(_ message: String) {
        cleanup()
        if test {
            FileHandle.standardError.write(Data("\(message)\n".utf8))
            exit(1)
        }
        let alert = NSAlert()
        alert.messageText = "REA-SONG"
        alert.informativeText = message
        alert.addButton(withTitle: localized("alert.ok"))
        alert.runModal()
        NSApp.terminate(nil)
    }

    private func cleanup() {
        headphones.page = nil
        headphones.stop()
        browser?.configuration.userContentController.removeScriptMessageHandler(forName: "headphone")
        if let rulesDirectory {
            try? FileManager.default.removeItem(at: rulesDirectory)
            self.rulesDirectory = nil
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) { cleanup() }
}

MainActor.assumeIsolated {
    let app = NSApplication.shared
    let player = Player()
    app.setActivationPolicy(CommandLine.arguments.dropFirst().contains("--self-test") ? .accessory : .regular)
    app.delegate = player
    withExtendedLifetime(player) { app.run() }
}
