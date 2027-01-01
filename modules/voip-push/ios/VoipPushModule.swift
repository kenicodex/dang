import CallKit
import ExpoModulesCore
import PushKit

/// PushKit VoIP pushes and CallKit incoming calls.
///
/// The PushKit registry is created when the module loads, so a VoIP push can wake a
/// closed app. Apple requires every VoIP push to be reported to CallKit right away.
/// Events that happen before JavaScript calls `ready()` are kept and delivered then.
public class VoipPushModule: Module {
  private let handler = VoipHandler()
  private var registry: PKPushRegistry?
  private var provider: CXProvider?
  private var jsReady = false
  private var pending: [(name: String, body: [String: Any])] = []

  public func definition() -> ModuleDefinition {
    Name("VoipPush")

    Events("onVoipToken", "onCallAnswered", "onCallEnded")

    OnCreate {
      self.setUp()
    }

    // Called by JavaScript once its listeners are attached. Flushes queued events.
    Function("ready") {
      DispatchQueue.main.async {
        self.jsReady = true
        let queued = self.pending
        self.pending.removeAll()
        for event in queued {
          self.sendEvent(event.name, event.body)
        }
      }
    }

    // Ends a ringing call in CallKit, for example when the caller hangs up.
    Function("endCall") { (callId: String) in
      DispatchQueue.main.async {
        guard let uuid = UUID(uuidString: callId) else { return }
        self.provider?.reportCall(with: uuid, endedAt: Date(), reason: .remoteEnded)
      }
    }
  }

  private func setUp() {
    handler.onToken = { [weak self] token in
      self?.emit("onVoipToken", ["token": token])
    }
    handler.onAnswer = { [weak self] details in
      self?.emit("onCallAnswered", details)
    }
    handler.onEnd = { [weak self] callId in
      self?.emit("onCallEnded", ["callId": callId])
    }

    self.provider = handler.ensureProvider()

    let registry = PKPushRegistry(queue: .main)
    registry.delegate = handler
    registry.desiredPushTypes = [.voIP]
    self.registry = registry
  }

  private func emit(_ name: String, _ body: [String: Any]) {
    DispatchQueue.main.async {
      if self.jsReady {
        self.sendEvent(name, body)
      } else {
        self.pending.append((name: name, body: body))
      }
    }
  }
}

/// PushKit and CallKit delegate. Kept separate because the delegate protocols need an NSObject.
final class VoipHandler: NSObject, PKPushRegistryDelegate, CXProviderDelegate {
  var provider: CXProvider?
  var onToken: ((String) -> Void)?
  var onAnswer: (([String: Any]) -> Void)?
  var onEnd: ((String) -> Void)?
  /// Calls reported to CallKit and still ringing, keyed by call id.
  private var calls: [String: [String: Any]] = [:]

  /// Returns the CallKit provider, creating it the first time it is needed.
  func ensureProvider() -> CXProvider {
    if let existing = provider { return existing }
    let config = CXProviderConfiguration(localizedName: "Dang")
    config.supportsVideo = true
    config.maximumCallsPerCallGroup = 1
    config.supportedHandleTypes = [.generic]
    let created = CXProvider(configuration: config)
    created.setDelegate(self, queue: nil)
    provider = created
    return created
  }

  // MARK: PKPushRegistryDelegate

  func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
    guard type == .voIP else { return }
    let token = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    onToken?(token)
  }

  func pushRegistry(_ registry: PKPushRegistry, didInvalidatePushTokenFor type: PKPushType) {
    // The next didUpdate call brings a new token.
  }

  func pushRegistry(
    _ registry: PKPushRegistry,
    didReceiveIncomingPushWith payload: PKPushPayload,
    for type: PKPushType,
    completion: @escaping () -> Void
  ) {
    guard type == .voIP else {
      completion()
      return
    }
    let data = payload.dictionaryPayload
    let callId = (data["callId"] as? String) ?? UUID().uuidString
    let uuid = UUID(uuidString: callId) ?? UUID()
    let kind = (data["callKind"] as? String) == "video" ? "video" : "audio"
    let name = (data["callerName"] as? String) ?? "Dang"

    calls[callId] = [
      "callId": callId,
      "channelId": (data["channelId"] as? String) ?? "",
      "callKind": kind,
      "callerName": name,
    ]

    let update = CXCallUpdate()
    update.remoteHandle = CXHandle(type: .generic, value: name)
    update.localizedCallerName = name
    update.hasVideo = kind == "video"
    update.supportsDTMF = false
    update.supportsHolding = false
    update.supportsGrouping = false
    update.supportsUngrouping = false

    // Apple requires every VoIP push to be reported to CallKit before the completion handler runs.
    // The provider is created on demand, so a push that arrives before the module finished
    // loading is still reported, instead of finishing without a call (which makes iOS end the app).
    let provider = ensureProvider()
    provider.reportNewIncomingCall(with: uuid, update: update) { _ in
      completion()
    }
  }

  // MARK: CXProviderDelegate

  func providerDidReset(_ provider: CXProvider) {
    calls.removeAll()
  }

  func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    let callId = action.callUUID.uuidString
    onAnswer?(calls[callId] ?? ["callId": callId])
    action.fulfill()
  }

  func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    let callId = action.callUUID.uuidString
    calls.removeValue(forKey: callId)
    onEnd?(callId)
    action.fulfill()
  }
}
