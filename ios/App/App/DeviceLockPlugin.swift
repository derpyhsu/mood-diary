import LocalAuthentication
import Capacitor

/// 用 iPhone 的 Face ID、Touch ID 或密碼確認是本人。名稱、參數和 Android 的 DeviceLockPlugin.java 一樣。
@objc(DeviceLockPlugin)
class DeviceLockPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DeviceLockPlugin"
    let jsName = "DeviceLock"
    let pluginMethods: [CAPPluginMethod] = ["isSecure", "verify"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    /// 只有確定沒設密碼才回 false；其他原因查不到時當作有鎖，不會因此放行
    @objc func isSecure(_ call: CAPPluginCall) {
        var error: NSError?
        let ok = LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: &error)
        call.resolve(["secure": ok || error?.code != LAError.passcodeNotSet.rawValue])
    }

    @objc func verify(_ call: CAPPluginCall) {
        let reason = call.getString("reason") ?? ""
        LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason.isEmpty ? "Mood Diary" : reason) { ok, error in
            if ok { call.resolve() } else { call.reject(error?.localizedDescription ?? "Not verified", (error as NSError?).map { String($0.code) }) }
        }
    }
}
