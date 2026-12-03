// Renders the real widget views (compiled from LittleHorizonWidget.swift) to PNGs for the App Store screenshots.
// Run through make-widget-shots.sh inside an iOS Simulator process.
import SwiftUI
import UIKit

let raw = CommandLine.arguments[1]          // appstore/screenshots/raw
let lang = CommandLine.arguments[2]         // tr | en
let outDir = raw + "/widgets-" + lang
try? FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)

// the widget data exactly as the game writes it
let city = CitySnapshot.from(FileManager.default.contents(atPath: raw + "/widget-\(lang).json"))
let wide = UIImage(contentsOfFile: raw + "/postcard-wide.jpg")
let square = UIImage(contentsOfFile: raw + "/postcard-square.jpg")
let entry = Entry(date: Date(), city: city, wide: wide, square: square)

let paperBg = LinearGradient(colors: [Color(red: 0.97, green: 0.96, blue: 0.93), Color(red: 0.98, green: 0.94, blue: 0.82)], startPoint: .top, endPoint: .bottom)
let todayBg = LinearGradient(colors: [Color(red: 0.97, green: 0.96, blue: 0.93), Color(red: 0.99, green: 0.94, blue: 0.86)], startPoint: .top, endPoint: .bottom)

@MainActor func save<V: View>(_ name: String, _ w: CGFloat, _ h: CGFloat, _ v: V) {
    let r = ImageRenderer(content: v.frame(width: w, height: h).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous)))
    r.scale = 3
    r.isOpaque = false
    if let d = r.uiImage?.pngData() { try? d.write(to: URL(fileURLWithPath: outDir + "/" + name + ".png")) }
}

MainActor.assumeIsolated {
    save("postcard-large", 364, 382, PostcardLarge(e: entry).background(paperBg))
    save("postcard-medium", 364, 170, PostcardMedium(e: entry).background(CityPicture(image: wide, city: city)))
    save("postcard-small", 170, 170, PostcardSmall(e: entry).background(CityPicture(image: square, city: city)))
    save("today-small", 170, 170, TodaySmall(c: city).padding(16).background(todayBg))
    save("today-medium", 364, 170, TodayMedium(c: city).padding(16).background(todayBg))
    save("city-medium", 364, 170, MediumView(c: city).padding(16).background(Backdrop(season: city.season)))
}
print("widgets", lang, "->", outDir)
