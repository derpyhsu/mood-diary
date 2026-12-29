import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> UIViewController {
        RootViewController()
    }

    public func updateUIViewController(_ vc: UIViewController, context: Context) {}
}

/// 包在網頁外面的一層。最外層畫面的大小由系統管，直接改會被改回去；包一層，鍵盤出來時才能真的把網頁縮短。
final class RootViewController: UIViewController {
    private let page = MainViewController()
    private var bottom: NSLayoutConstraint?

    /// 底部要讓出多少
    var inset: CGFloat = 0 {
        didSet {
            guard inset != oldValue else { return }
            bottom?.constant = -inset
            view.layoutIfNeeded()
        }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        addChild(page)
        page.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(page.view)
        let bottom = page.view.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        NSLayoutConstraint.activate([
            page.view.topAnchor.constraint(equalTo: view.topAnchor),
            page.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            page.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bottom,
        ])
        self.bottom = bottom
        page.didMove(toParent: self)
    }

    /// iPhone Duo 收合、展開：先收鍵盤，不然新舊兩個螢幕的鍵盤位置會混在一起算
    override func viewWillTransition(to size: CGSize, with coordinator: UIViewControllerTransitionCoordinator) {
        page.webView?.endEditing(true)
        // 只收鍵盤的話，網頁還以為在打字，收起來的刪除鈕不會回來
        page.webView?.evaluateJavaScript("document.activeElement && document.activeElement.blur()")
        inset = 0
        super.viewWillTransition(to: size, with: coordinator)
    }

    override var childForStatusBarStyle: UIViewController? { page }
    override var childForStatusBarHidden: UIViewController? { page }
    override var childForHomeIndicatorAutoHidden: UIViewController? { page }
}
