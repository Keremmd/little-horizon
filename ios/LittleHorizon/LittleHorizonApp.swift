import SwiftUI
import AVFoundation

@main
struct LittleHorizonApp: App {
    @Environment(\.scenePhase) private var scenePhase

    init() {
        // Ambient: mixes with the player's own music and respects the silent switch.
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color(red: 0.557, green: 0.737, blue: 0.796))
                .preferredColorScheme(.light)
                .persistentSystemOverlays(.hidden)
                .onOpenURL { url in GameBridge.shared.open(url) }
        }
        .onChange(of: scenePhase) { phase in
            if phase != .active {
                GameBridge.shared.flushSave()
                // let the save land, then refresh the home-screen widget
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { GameBridge.shared.forceWidgetReload() }
            }
        }
    }
}
