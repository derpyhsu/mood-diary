import Photos
import PhotosUI
import Capacitor

/// 讀 iPhone 的相簿。只讀：日記裡存的是照片的識別碼（ph://…），不複製原圖、不修改、不上傳。
/// 名稱、參數、回傳和 Android 的 GalleryPlugin.java 一樣。
///
/// 只記識別碼的話，之後要再讀原圖就需要相簿權限；「有限存取」也可以：
/// - 完整取用：系統的選照片畫面，挑幾張給幾張
/// - 有限存取：系統的選照片畫面不會順便開放權限，所以改叫「選取更多照片」，新勾的那幾張就是要放進日記的，只要挑一次
@objc(GalleryPlugin)
class GalleryPlugin: CAPPlugin, CAPBridgedPlugin, PHPickerViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
    let identifier = "GalleryPlugin"
    let jsName = "Gallery"
    let pluginMethods: [CAPPluginMethod] = ["pick", "thumb", "access"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
    private static let scheme = "ph://"
    private static let most = 20
    private let queue = DispatchQueue(label: "gallery", qos: .userInitiated, attributes: .concurrent)
    private var picking: CAPPluginCall?

    // ── 選照片 ──

    @objc func pick(_ call: CAPPluginCall) {
        let first = PHPhotoLibrary.authorizationStatus(for: .readWrite) == .notDetermined
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
            DispatchQueue.main.async {
                switch status {
                case .authorized: self.showPicker(call)
                // 剛剛在權限視窗裡挑的就是要放的，不用再挑一次
                case .limited: first ? self.finish(call, Self.allowed()) : self.showLimited(call)
                default: call.reject("No access", "DENIED")
                }
            }
        }
    }

    /// 放回備份之後用：重裝過的話權限會歸零，不問就看不到以前的照片。問過了就不會再跳
    @objc func access(_ call: CAPPluginCall) {
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { _ in call.resolve() }
    }

    private func showPicker(_ call: CAPPluginCall) {
        guard let host = bridge?.viewController, picking == nil else { return call.reject("Busy", "FAILED") }
        var config = PHPickerConfiguration(photoLibrary: .shared())
        config.filter = .images
        config.selectionLimit = Self.most
        config.selection = .ordered
        let picker = PHPickerViewController(configuration: config)
        picker.delegate = self
        picking = call
        host.present(picker, animated: true) { picker.presentationController?.delegate = self }
    }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let call = picking else { return }
        picking = nil
        finish(call, results.compactMap(\.assetIdentifier))
    }

    /// 往下滑關掉＝沒有挑
    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        guard let call = picking else { return }
        picking = nil
        finish(call, [])
    }

    private func showLimited(_ call: CAPPluginCall) {
        guard let host = bridge?.viewController else { return call.reject("Busy", "FAILED") }
        let before = Set(Self.allowed())
        PHPhotoLibrary.shared().presentLimitedLibraryPicker(from: host) { added in
            self.queue.async { self.settle(call, before, added) }
        }
    }

    /// 剛勾的照片，系統要過一下才真的開放給 App 讀；馬上去問會說沒有這張。等它出現，最多約 2 秒
    private func settle(_ call: CAPPluginCall, _ before: Set<String>, _ added: [String], _ tries: Int = 0) {
        let fresh = Self.allowed().filter { !before.contains($0) }
        let ready = added.isEmpty ? !fresh.isEmpty : Set(added).isSubset(of: fresh)
        if !ready && tries < (added.isEmpty ? 3 : 10) {
            return queue.asyncAfter(deadline: .now() + 0.2) { self.settle(call, before, added, tries + 1) }
        }
        if fresh.isEmpty { call.resolve(["photos": [], "none": true]) } else { finish(call, fresh) }
    }

    private static func allowed() -> [String] {
        let o = PHFetchOptions()
        o.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: true)]
        var ids: [String] = []
        PHAsset.fetchAssets(with: .image, options: o).enumerateObjects { a, _, _ in ids.append(a.localIdentifier) }
        return ids
    }

    private func finish(_ call: CAPPluginCall, _ ids: [String]) {
        queue.async {
            var found: [String: PHAsset] = [:]
            PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil).enumerateObjects { a, _, _ in
                if a.mediaType == .image { found[a.localIdentifier] = a }
            }
            let photos: [JSObject] = ids.compactMap { found[$0] }.map { a in
                [
                    "id": Self.scheme + a.localIdentifier,
                    "d": Int((a.creationDate?.timeIntervalSince1970 ?? 0) * 1000),
                    "n": PHAssetResource.assetResources(for: a).first?.originalFilename ?? "",
                    "s": 0,
                ]
            }
            call.resolve(["photos": photos])
        }
    }

    // ── 縮圖 ──

    @objc func thumb(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? "", size = CGFloat(call.getInt("size") ?? 320)
        queue.async {
            let status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
            guard status == .authorized || status == .limited else { return call.reject("No access", "DENIED") }
            guard id.hasPrefix(Self.scheme),
                  let asset = PHAsset.fetchAssets(withLocalIdentifiers: [String(id.dropFirst(Self.scheme.count))], options: nil).firstObject
            else { return call.reject("Photo is gone", "GONE") }
            do {
                let folder = try Self.folder()
                // 檔名帶修改時間：在相簿裡編輯過，這裡也會跟著換
                let name = asset.localIdentifier.replacingOccurrences(of: "/", with: "_") + "-\(Int(asset.modificationDate?.timeIntervalSince1970 ?? 0))-\(Int(size))"
                let file = folder.appendingPathComponent(name + ".jpg")
                if FileManager.default.fileExists(atPath: file.path) { return call.resolve(["path": file.absoluteString]) }
                self.image(asset, size, full: true) { image in
                    if let image { return self.store(image, file, call) }
                    // 原圖暫時拿不到（例如只在 iCloud、現在沒網路）：先用手機裡的小圖頂著，下次再試
                    self.image(asset, size, full: false) { low in
                        guard let low else { return call.reject("Cannot open photo", "FAILED") }
                        self.store(low, folder.appendingPathComponent(name + "-low.jpg"), call)
                    }
                }
            } catch { call.reject("Cannot open photo", "FAILED") }
        }
    }

    private static func folder() throws -> URL {
        let u = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("photos", isDirectory: true)
        try FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }

    /// 從原圖縮小，短邊縮到 size；全景照這種很長的，長邊最多 2.4 倍。不會放大。
    private func image(_ asset: PHAsset, _ size: CGFloat, full: Bool, _ done: @escaping (UIImage?) -> Void) {
        let w = CGFloat(max(1, asset.pixelWidth)), h = CGFloat(max(1, asset.pixelHeight))
        let k = min(1, min(size / min(w, h), size * 2.4 / max(w, h)))
        let o = PHImageRequestOptions()
        o.deliveryMode = full ? .highQualityFormat : .fastFormat
        o.resizeMode = full ? .exact : .fast
        o.isNetworkAccessAllowed = full
        o.version = .current
        PHImageManager.default().requestImage(for: asset, targetSize: CGSize(width: (w * k).rounded(), height: (h * k).rounded()), contentMode: .aspectFit, options: o) { image, _ in
            self.queue.async { done(image) }
        }
    }

    private func store(_ image: UIImage, _ file: URL, _ call: CAPPluginCall) {
        do {
            guard let data = image.jpegData(compressionQuality: 0.9) else { throw CocoaError(.fileWriteUnknown) }
            try data.write(to: file, options: .atomic)
            call.resolve(["path": file.absoluteString])
        } catch { call.reject("Cannot open photo", "FAILED") }
    }
}
