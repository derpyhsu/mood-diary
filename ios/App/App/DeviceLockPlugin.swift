import LocalAuthentication
import UIKit
import Capacitor

/// 用 iPhone 的 Face ID、Touch ID 或密碼確認是本人。名稱、參數和 Android 的 DeviceLockPlugin.java 一樣。
@objc(DeviceLockPlugin)
class DeviceLockPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DeviceLockPlugin"
    let jsName = "DeviceLock"
    let pluginMethods: [CAPPluginMethod] = ["isSecure", "verify", "arm"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    /// 只有確定沒設密碼才回 false；其他原因查不到時當作有鎖，不會因此放行
    @objc func isSecure(_ call: CAPPluginCall) {
        var error: NSError?
        let ok = LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: &error)
        call.resolve(["secure": ok || error?.code != LAError.passcodeNotSet.rawValue])
    }

    /// App 鎖開著時，進背景的瞬間蓋住畫面，「App 切換畫面」的縮圖才不會露出日記
    @objc func arm(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async {
            self.armed = on
            call.resolve()
        }
    }

    private var armed = false
    private var curtain: UIView?

    override func load() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(hide), name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(show), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc private func hide() {
        guard armed, curtain == nil, let window = bridge?.viewController?.view.window else { return }
        let v = UIView(frame: window.bounds)
        v.backgroundColor = UIColor(red: 246 / 255, green: 195 / 255, blue: 68 / 255, alpha: 1)
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        window.addSubview(v)
        curtain = v
    }

    /// 網頁自己的遮蓋這時已經畫好，直接拿掉不會閃出內容
    @objc private func show() {
        curtain?.removeFromSuperview()
        curtain = nil
    }

    @objc func verify(_ call: CAPPluginCall) {
        let reason = call.getString("reason") ?? ""
        LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason.isEmpty ? "Mood Diary" : reason) { ok, error in
            if ok { call.resolve() } else { call.reject(error?.localizedDescription ?? "Not verified", (error as NSError?).map { String($0.code) }) }
        }
    }
}
