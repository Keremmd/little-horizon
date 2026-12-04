import SwiftUI
import AVFoundation

@main
struct LittleHorizonApp: App {
    @Environment(\.scenePhase) private var scenePhase

    init() {
        // Playback: the game is heard even with the silent switch on (the volume sliders in Settings turn it down),
        // and mixWithOthers keeps the player's own music playing underneath.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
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
            if phase == .active { try? AVAudioSession.sharedInstance().setActive(true) } // after a call or Siri
            if phase != .active {
                GameBridge.shared.flushSave()
                // let the save land, then refresh the home-screen widget
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { GameBridge.shared.forceWidgetReload() }
            }
        }
    }
}
