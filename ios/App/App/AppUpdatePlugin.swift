import UIKit
import Capacitor

/// iPhone 沒有像 Google Play 那種更新視窗：問 App Store 現在是哪一版，有新的由網頁跳出面板，按了帶去 App Store。
/// 只送出 App 的代號和手機設定的國家，不含任何日記內容。
@objc(AppUpdatePlugin)
class AppUpdatePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AppUpdatePlugin"
    let jsName = "AppUpdate"
    let pluginMethods: [CAPPluginMethod] = ["info", "start"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
    private var storeId: Int?

    @objc func info(_ call: CAPPluginCall) {
        let main = Bundle.main
        var url = URLComponents(string: "https://itunes.apple.com/lookup")!
        url.queryItems = [URLQueryItem(name: "bundleId", value: main.bundleIdentifier)]
        if let country = Locale.current.region?.identifier, country.count == 2 {
            url.queryItems?.append(URLQueryItem(name: "country", value: country.lowercased()))
        }
        var request = URLRequest(url: url.url!, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 8)
        request.httpShouldHandleCookies = false
        URLSession(configuration: .ephemeral).dataTask(with: request) { data, _, _ in
            guard let data, let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let app = (json["results"] as? [[String: Any]])?.first,
                  let version = app["version"] as? String, let id = app["trackId"] as? Int
            else { return call.reject("Cannot check", "FAILED") }
            DispatchQueue.main.async {
                self.storeId = id
                call.resolve([
                    "current": main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "",
                    "version": version,
                    "needs": app["minimumOsVersion"] as? String ?? "",
                    "system": UIDevice.current.systemVersion,
                ])
            }
        }.resume()
    }

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = self.storeId, let url = URL(string: "https://apps.apple.com/app/id\(id)") else { return call.reject("No update", "FAILED") }
            UIApplication.shared.open(url) { $0 ? call.resolve() : call.reject("Cannot open", "FAILED") }
        }
    }
}
