import UIKit
import WebKit
import LocalAuthentication
import CoreLocation
import UserNotifications

/// Same job as MainActivity on Android: shows www/index.html and answers window.Android.save / call.
/// Calls: auth (Face ID, passcode fallback), location, alarms. Answers go back through window.__nat(id, json).
final class WebViewController: UIViewController, WKScriptMessageHandler, WKUIDelegate, CLLocationManagerDelegate {
    private var web: WKWebView!
    private let lm = CLLocationManager()
    private var locIds: [Int] = []
    private var locTimer: Timer?

    private let bridgeJS = """
    window.IOS = true;
    window.Android = {
      save: function (n, b) { window.webkit.messageHandlers.native.postMessage({ t: 'save', name: n, b64: b }); },
      print: function (n, b) { window.webkit.messageHandlers.native.postMessage({ t: 'print', name: n, b64: b }); },
      share: function (n, b) { window.webkit.messageHandlers.native.postMessage({ t: 'share', name: n, b64: b }); },
      call: function (i, n, a) { window.webkit.messageHandlers.native.postMessage({ t: 'call', id: i, name: n, arg: String(a || '') }); }
    };
    """

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor { t in
            t.userInterfaceStyle == .dark ? UIColor(red: 0.067, green: 0.086, blue: 0.110, alpha: 1)
                                          : UIColor(red: 0.949, green: 0.957, blue: 0.969, alpha: 1)
        }

        let cfg = WKWebViewConfiguration()
        let ucc = WKUserContentController()
        ucc.addUserScript(WKUserScript(source: bridgeJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        ucc.add(self, name: "native")
        cfg.userContentController = ucc
        web = WKWebView(frame: .zero, configuration: cfg)
        web.uiDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        web.backgroundColor = view.backgroundColor
        web.isOpaque = false

        /* blue strip behind the status bar, same colour as the page's top bar */
        let strip = UIView()
        strip.backgroundColor = UIColor(red: 0.043, green: 0.361, blue: 0.678, alpha: 1)
        strip.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(strip)
        view.addSubview(web)
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            strip.topAnchor.constraint(equalTo: view.topAnchor),
            strip.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            strip.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            strip.bottomAnchor.constraint(equalTo: g.topAnchor),
            web.topAnchor.constraint(equalTo: g.topAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: g.bottomAnchor)
        ])

        lm.delegate = self
        lm.desiredAccuracy = kCLLocationAccuracyBest

        if let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "www") {
            web.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    // MARK: messages from the page

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any], let t = d["t"] as? String else { return }
        if t == "save" {
            save(name: d["name"] as? String ?? "file", b64: d["b64"] as? String ?? "")
        } else if t == "share" {
            sharePDF(name: d["name"] as? String ?? "document.pdf", b64: d["b64"] as? String ?? "")
        } else if t == "print" {
            printPDF(name: d["name"] as? String ?? "document", b64: d["b64"] as? String ?? "")
        } else if t == "call" {
            let id = (d["id"] as? NSNumber)?.intValue ?? -1
            let name = d["name"] as? String ?? ""
            let arg = d["arg"] as? String ?? ""
            switch name {
            case "auth": auth(id, arg)
            case "location": location(id)
            case "alarms": alarms(id, arg)
            default: reply(id, err("أمر غير معروف"))
            }
        }
    }

    private func json(_ o: [String: Any]) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) else { return "{}" }
        return s
    }
    private func err(_ m: String) -> String { json(["err": m]) }
    private func reply(_ id: Int, _ j: String) {
        web.evaluateJavaScript("window.__nat&&window.__nat(\(id),\(j))", completionHandler: nil)
    }

    // MARK: save / share (the share sheet has "Save to Files")

    private func save(name: String, b64: String) {
        guard let data = Data(base64Encoded: b64) else { return }
        let safe = name.replacingOccurrences(of: "/", with: "-")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
        do { try data.write(to: url, options: .atomic) } catch { return }
        let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        vc.popoverPresentationController?.sourceView = view
        vc.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(vc, animated: true)
    }

    private func sharePDF(name: String, b64: String) {
        guard let data = Data(base64Encoded: b64) else { return }
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name.replacingOccurrences(of: "/", with: " "))
        try? data.write(to: url)
        let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        vc.popoverPresentationController?.sourceView = view
        present(vc, animated: true)
    }

    // MARK: print (iOS print sheet with the available AirPrint printers)

    private func printPDF(name: String, b64: String) {
        guard let data = Data(base64Encoded: b64), UIPrintInteractionController.isPrintingAvailable else { return }
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = name
        let pc = UIPrintInteractionController.shared
        pc.printInfo = info
        pc.printingItem = data
        pc.present(animated: true, completionHandler: nil)
    }

    // MARK: Face ID (passcode as fallback)

    private func auth(_ id: Int, _ reason: String) {
        let ctx = LAContext()
        var e: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthentication, error: &e) else {
            reply(id, err("فعّل Face ID أو رمز القفل في الآيفون الأول"))
            return
        }
        ctx.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason.isEmpty ? "تأكيد الهوية" : reason) { ok, _ in
            DispatchQueue.main.async { self.reply(id, ok ? "{\"ok\":true}" : self.err("التحقق اتلغى")) }
        }
    }

    // MARK: location

    private func location(_ id: Int) {
        locIds.append(id)
        switch lm.authorizationStatus {
        case .notDetermined: lm.requestWhenInUseAuthorization()   /* continues in locationManagerDidChangeAuthorization */
        case .denied, .restricted: failLoc("لازم تسمح للتطبيق بالموقع من إعدادات الآيفون")
        default: lm.requestLocation()
        }
        locTimer?.invalidate()
        locTimer = Timer.scheduledTimer(withTimeInterval: 20, repeats: false) { [weak self] _ in
            self?.failLoc("مقدرتش أحدد موقعك. اطلع مكان مفتوح وجرب تاني")
        }
    }

    private func failLoc(_ m: String) {
        locTimer?.invalidate()
        let ids = locIds; locIds = []
        ids.forEach { reply($0, err(m)) }
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        guard !locIds.isEmpty else { return }
        switch m.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways: m.requestLocation()
        case .denied, .restricted: failLoc("لازم تسمح للتطبيق بالموقع من إعدادات الآيفون")
        default: break
        }
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last, !locIds.isEmpty else { return }
        locTimer?.invalidate()
        var mock = false
        if #available(iOS 15.0, *) { mock = l.sourceInformation?.isSimulatedBySoftware ?? false }
        let j = json(["lat": l.coordinate.latitude, "lon": l.coordinate.longitude, "acc": l.horizontalAccuracy, "mock": mock])
        let ids = locIds; locIds = []
        ids.forEach { reply($0, j) }
    }

    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        failLoc("مقدرتش أحدد موقعك. اطلع مكان مفتوح وجرب تاني")
    }

    // MARK: reminders: weekly repeating notifications for every working weekday

    private func alarms(_ id: Int, _ arg: String) {
        guard let data = arg.data(using: .utf8),
              let arr = (try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]] else {
            reply(id, err("بيانات التنبيه غلط")); return
        }
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound]) { _, _ in }
        center.getPendingNotificationRequests { reqs in
            center.removePendingNotificationRequests(withIdentifiers: reqs.map { $0.identifier }.filter { $0.hasPrefix("att-") })
            for a in arr {
                let aid = (a["id"] as? NSNumber)?.intValue ?? 0
                let hour = (a["hour"] as? NSNumber)?.intValue ?? 0
                let min = (a["min"] as? NSNumber)?.intValue ?? 0
                let text = a["text"] as? String ?? ""
                let off = (a["off"] as? [NSNumber])?.map { $0.intValue } ?? []
                for wd in 1...7 where !off.contains(wd) {   /* weekday: Sunday = 1, same as the page sends */
                    let c = UNMutableNotificationContent()
                    c.title = "عالم التبريد"
                    c.body = text
                    c.sound = .default
                    var dc = DateComponents()
                    dc.hour = hour; dc.minute = min; dc.weekday = wd
                    let trig = UNCalendarNotificationTrigger(dateMatching: dc, repeats: true)
                    center.add(UNNotificationRequest(identifier: "att-\(aid)-\(wd)", content: c, trigger: trig), withCompletionHandler: nil)
                }
            }
            DispatchQueue.main.async { self.reply(id, "{\"ok\":true}") }
        }
    }

    // MARK: alert() / confirm() from the page

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "تمام", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "تمام", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }
}
