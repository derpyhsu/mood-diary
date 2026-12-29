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
    private var pinned: NSKeyValueObservation?

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(DeviceLockPlugin())
        bridge?.registerPluginInstance(GalleryPlugin())
        bridge?.registerPluginInstance(AppUpdatePlugin())
        webView?.addGestureRecognizer(edgeBack)
        // 鍵盤升降時網頁還沒畫到的地方會露出底色；跟著畫面走，才不會閃一塊別的顏色
        pageColor = webView?.observe(\.underPageBackgroundColor, options: [.initial, .new]) { w, _ in
            DispatchQueue.main.async {
                for v in [w, w.scrollView, w.superview, w.window] { v?.backgroundColor = w.underPageBackgroundColor }
            }
        }
        // 點進被鍵盤擋住的文字時，iOS 會自己把整頁往上推，上面的按鈕就不見了。
        // 我們已經把網頁縮短，各頁也都在自己裡面捲動，所以最外層一律釘在原位
        pinned = webView?.scrollView.observe(\.contentOffset) { s, _ in
            if s.contentOffset != .zero { s.contentOffset = .zero }
        }
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(onKeyboard(_:)), name: UIResponder.keyboardWillShowNotification, object: nil)
        center.addObserver(self, selector: #selector(onKeyboard(_:)), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        center.addObserver(self, selector: #selector(onKeyboard(_:)), name: UIResponder.keyboardWillHideNotification, object: nil)
        center.addObserver(self, selector: #selector(onKeyboardShown(_:)), name: UIResponder.keyboardDidShowNotification, object: nil)
    }

    /// 鍵盤出現時把網頁縮短（和 Android 一樣）。不縮的話 iOS 會把整頁往上推，內容疊到狀態列下面
    @objc private func onKeyboard(_ note: Notification) {
        if note.name == UIResponder.keyboardWillShowNotification { keyboardUp = true }
        if note.name == UIResponder.keyboardWillHideNotification { keyboardUp = false }
        // iPhone Duo 展開、收合時，鍵盤沒開也會用舊螢幕的尺寸報一次位置，照著算會空一大塊
        guard keyboardUp, let host = parent?.view, let top = keyboardTop(note, in: host) else { return shrink(0) }
        let covered = max(0, host.bounds.maxY - top)
        shrink(covered > 0 ? covered + barExtra : 0)
    }

    private var keyboardUp = false

    /// 鍵盤上方那條「⌃ ⌄ ✓」：新版 iOS 改成浮在鍵盤外面，不算在鍵盤高度裡，會蓋住最後一行字。
    /// 鍵盤停好後量它實際多蓋了多少，下次一開始就留好；接實體鍵盤時只有這一條，也一樣要留
    private var barExtra: CGFloat = 0

    @objc private func onKeyboardShown(_ note: Notification) {
        guard keyboardUp, let webView, let host = parent?.view, let top = keyboardTop(note, in: host),
              let bar = webView.scrollView.subviews.lazy.compactMap({ $0.inputAccessoryView }).first, bar.window != nil else { return }
        let barTop = host.convert(bar.convert(bar.bounds, to: nil), from: nil).minY
        barExtra = min(80, max(0, top - barTop))
        shrink(max(0, host.bounds.maxY - min(top, barTop)))
    }

    private func keyboardTop(_ note: Notification, in host: UIView) -> CGFloat? {
        (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue).map { host.convert($0.cgRectValue, from: nil).minY }
    }

    private func shrink(_ by: CGFloat) {
        (parent as? RootViewController)?.inset = by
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
