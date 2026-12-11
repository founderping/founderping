import Foundation

@objc(FounderPingBridge)
public final class FounderPingBridge: NSObject {
    @objc public static func start() {
        FounderPing.start()
    }

    @objc public static func mount(_ touchpoint: String) {
        FounderPing.mount(touchpoint)
    }

    @objc public static func setUser(_ identifier: String?) {
        FounderPing.setUser(identifier)
    }

    @objc public static func deleteData() {
        FounderPing.deleteData()
    }

    @objc public static func goLive() {
        FounderPing.goLive()
    }

    @objc(notifyIfLive:note:hasQuietMs:quietMs:)
    public static func notifyIfLive(
        _ event: String,
        note: String?,
        hasQuietMs: Bool,
        quietMs: Double
    ) {
        let quietValue: Int?
        if hasQuietMs && quietMs.isFinite && quietMs >= 0 {
            let truncated = quietMs.rounded(.towardZero)
            quietValue = truncated >= Double(Int.max) ? Int.max : Int(truncated)
        } else {
            quietValue = nil
        }
        FounderPing.notifyIfLive(event, note: note, quietMs: quietValue)
    }

    @objc public static func hide() {
        FounderPing.hide()
    }

    @objc public static func useHostedPageForTesting(_ urlString: String) {
        guard let url = URL(string: urlString) else {
            return
        }
        FounderPing.useHostedPageForTesting(url)
    }
}
