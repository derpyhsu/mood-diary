import UIKit
import Capacitor

/// App 的主畫面：網頁沿用 src，這裡只加 iPhone 需要的左滑返回和鍵盤處理（做法同檢舉快手）。
/// 從左邊緣往右滑：先關最上層的面板，再回上一頁；在三個分頁上不做事（見 src/core/ios.ts）。
class MainViewController: CAPBridgeViewController, UIGestureRecognizerDelegate {
    private lazy var edgeBack: UIScreenEdgePanGestureRecognizer = {
        let g = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(onEdgeBack(_:)))
        g.edges = .left
        g.delegate = self
        return g
    }()

    private var pageColor: NSKeyValueObservation?

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(DeviceLockPlugin())
        bridge?.registerPluginInstance(GalleryPlugin())
        webView?.addGestureRecognizer(edgeBack)
        // 鍵盤升降時網頁還沒畫到的地方會露出底色；跟著畫面走，才不會閃一塊別的顏色
        pageColor = webView?.observe(\.underPageBackgroundColor, options: [.initial, .new]) { w, _ in
            DispatchQueue.main.async {
                for v in [w, w.scrollView, w.superview, w.window] { v?.backgroundColor = w.underPageBackgroundColor }
            }
        }
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(onKeyboard(_:)), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        center.addObserver(self, selector: #selector(onKeyboard(_:)), name: UIResponder.keyboardWillHideNotification, object: nil)
    }

    /// 鍵盤出現時把網頁縮短（和 Android 一樣）。不縮的話 iOS 會把整頁往上推，內容疊到狀態列下面
    @objc private func onKeyboard(_ note: Notification) {
        guard let webView, let host = webView.superview,
              let end = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue else { return }
        let full = host.bounds
        let hidden = note.name == UIResponder.keyboardWillHideNotification
        let covered = hidden ? 0 : max(0, full.maxY - host.convert(end, from: nil).minY)
        webView.frame = CGRect(x: full.minX, y: full.minY, width: full.width, height: full.height - covered)
    }

    @objc private func onEdgeBack(_ g: UIScreenEdgePanGestureRecognizer) {
        guard g.state == .ended, let view = g.view else { return }
        // 滑得夠遠，或甩得夠快才算；滑一點又放回去就取消
        guard g.translation(in: view).x > view.bounds.width * 0.25 || g.velocity(in: view).x > 500 else { return }
        webView?.evaluateJavaScript("!!(window.__nativeBack && window.__nativeBack())", completionHandler: nil)
    }

    /// 從邊緣開始的滑動先給「返回」，不會同時捲動頁面或翻照片
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
        g === edgeBack && other is UIPanGestureRecognizer
    }
}
