import WidgetKit
import SwiftUI
import UIKit

// MARK: - data written by the game (see WidgetStore in GameView.swift and LH.widgetExtra in ui.js)

struct DailyTask {
    var title: String
    var a: Int
    var b: Int
    var done: Bool
    var complete: Bool { done || a >= b }
}

struct CitySnapshot {
    var pop = 0
    var gold = 0
    var happy = 60
    var net = 0
    var season = 0
    var stageName = "Mezra"
    var seasonName = ""
    var city = ""
    var day = 1
    var tourists = 0
    var lang = "tr"
    var empty = true
    // v3
    var hour = 12
    var fest = false
    var goalTitle = ""
    var goalA = 0
    var goalB = 1
    var streak = 0
    var tasks: [DailyTask] = []
    var market = ""
    var marketMult = 1.6
    var memE = ""
    var memText = ""
    var memDay = 0
    var strings: [String: String] = [:]

    static let group = "group.com.littlehorizon.game"
    static let key = "widget.v1"

    static func load() -> CitySnapshot { from(UserDefaults(suiteName: group)?.data(forKey: key)) }

    /// Parses the `widget` block the game writes (also used by the screenshot renderer).
    static func from(_ data: Data?) -> CitySnapshot {
        var s = CitySnapshot()
        s.lang = Locale.preferredLanguages.first?.hasPrefix("tr") == true ? "tr" : "en"
        guard let d = data,
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return s }
        func int(_ k: String, _ from: [String: Any]? = nil) -> Int { ((from ?? o)[k] as? NSNumber)?.intValue ?? 0 }
        s.pop = int("pop"); s.gold = int("gold"); s.happy = int("happy"); s.net = int("net")
        s.season = int("season"); s.day = max(1, int("day")); s.tourists = int("tourists")
        s.stageName = o["stageName"] as? String ?? s.stageName
        s.seasonName = o["seasonName"] as? String ?? ""
        s.city = o["city"] as? String ?? ""
        s.lang = o["lang"] as? String ?? s.lang
        s.hour = o["hour"] == nil ? 12 : int("hour")
        s.fest = o["fest"] as? Bool ?? false
        if let g = o["goal"] as? [String: Any] {
            s.goalTitle = g["title"] as? String ?? ""
            s.goalA = int("a", g); s.goalB = max(1, int("b", g))
        }
        s.streak = int("streak")
        if let ts = o["tasks"] as? [[String: Any]] {
            s.tasks = ts.map { DailyTask(title: $0["title"] as? String ?? "", a: int("a", $0), b: max(1, int("b", $0)), done: $0["done"] as? Bool ?? false) }
        }
        s.market = o["market"] as? String ?? ""
        s.marketMult = (o["marketMult"] as? NSNumber)?.doubleValue ?? 1.6
        s.memE = o["memE"] as? String ?? ""
        s.memText = o["memText"] as? String ?? ""
        s.memDay = int("memDay")
        s.strings = o["strings"] as? [String: String] ?? [:]
        s.empty = false
        return s
    }

    static let preview: CitySnapshot = {
        var s = CitySnapshot()
        let tr = Locale.preferredLanguages.first?.hasPrefix("tr") == true
        s.lang = tr ? "tr" : "en"
        s.pop = 1240; s.gold = 18450; s.happy = 78; s.net = 212; s.season = 1; s.day = 9; s.tourists = 64; s.empty = false
        s.stageName = tr ? "Kasaba" : "Town"; s.seasonName = tr ? "Yaz" : "Summer"; s.city = tr ? "Serbest Oyun" : "Free Play"
        s.goalTitle = tr ? "1.000 nüfusa ulaş" : "Reach 1,000 residents"; s.goalA = 640; s.goalB = 1000
        s.streak = 4
        s.tasks = [DailyTask(title: tr ? "3 yapı inşa et" : "Build 3 things", a: 3, b: 3, done: true),
                   DailyTask(title: tr ? "Haritada 2 sürpriz bul" : "Find 2 surprises on the map", a: 1, b: 2, done: false),
                   DailyTask(title: tr ? "400 altın kazan" : "Earn 400 gold", a: 120, b: 400, done: false)]
        s.market = tr ? "Şarap" : "Wine"
        s.memE = "🛍️"; s.memText = tr ? "Çarşı seti tamamlandı" : "The Market Street set came together"; s.memDay = 8
        return s
    }()

    var tr: Bool { lang == "tr" }
    var seasonEmoji: String { ["🌸", "☀️", "🍂", "❄️"][max(0, min(3, season))] }
    var night: Bool { hour >= 20 || hour < 6 }
    var goalFrac: Double { min(1, Double(goalA) / Double(max(1, goalB))) }
    var tasksDone: Int { tasks.filter(\.complete).count }

    /// Game-supplied string (already in the game's language) with a fallback.
    func s(_ k: String, _ trText: String, _ enText: String) -> String { strings[k] ?? (tr ? trText : enText) }
    var dayText: String { tr ? "\(day). gün" : "Day \(day)" }
    var streakText: String { s("streak", "{n} gün seri", "{n}-day streak").replacingOccurrences(of: "{n}", with: "\(streak)") }
    var marketText: String { "\(market) ×\(String(format: "%.1f", marketMult))" }
}

func short(_ n: Int) -> String {
    let a = abs(n)
    let sign = n < 0 ? "−" : ""
    if a >= 1_000_000 { return sign + String(format: "%.1fM", Double(a) / 1_000_000) }
    if a >= 10_000 { return sign + "\(a / 1000)K" }
    if a >= 1_000 { return sign + String(format: "%.1fK", Double(a) / 1000) }
    return sign + "\(a)"
}

// MARK: - timeline

struct Entry: TimelineEntry {
    let date: Date
    let city: CitySnapshot
    var wide: UIImage? = nil
    var square: UIImage? = nil
}

enum Postcard {
    /// JPEGs the game renders when the app goes to the background.
    static func image(_ name: String) -> UIImage? {
        guard let u = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: CitySnapshot.group)?.appendingPathComponent(name) else { return nil }
        return UIImage(contentsOfFile: u.path)
    }
    /// Widget-gallery pictures shipped with the extension (the title-screen demo city).
    static func bundled(_ name: String) -> UIImage? {
        guard let u = Bundle.main.url(forResource: name, withExtension: "jpg") else { return nil }
        return UIImage(contentsOfFile: u.path)
    }
    static var sample: Entry { Entry(date: Date(), city: .preview, wide: bundled("preview-wide"), square: bundled("preview-square")) }
    static func entry(preview: Bool) -> Entry {
        let c = CitySnapshot.load()
        if preview && c.empty { return sample }
        return Entry(date: Date(), city: c, wide: image("postcard-wide.jpg"), square: image("postcard-square.jpg"))
    }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Postcard.sample }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(Postcard.entry(preview: context.isPreview))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        // the app asks WidgetKit to reload whenever the city changes; this is only a safety net
        let next = Calendar.current.date(byAdding: .hour, value: 2, to: Date()) ?? Date()
        completion(Timeline(entries: [Postcard.entry(preview: false)], policy: .after(next)))
    }
}

// MARK: - palette & shared pieces

private let ink = Color(red: 0.17, green: 0.18, blue: 0.16)
private let muted = Color(red: 0.52, green: 0.52, blue: 0.48)
private let green = Color(red: 0.29, green: 0.44, blue: 0.33)
private let gold = Color(red: 0.84, green: 0.64, blue: 0.23)
private let paper = Color(red: 0.97, green: 0.96, blue: 0.93)
private let chip = Color(red: 0.92, green: 0.91, blue: 0.87)
private let popBlue = Color(red: 0.42, green: 0.55, blue: 0.70)
private let flame = Color(red: 0.89, green: 0.45, blue: 0.27)

private func moodColor(_ h: Int) -> Color { h >= 65 ? green : h >= 40 ? gold : Color(red: 0.75, green: 0.33, blue: 0.27) }

private func seasonTint(_ season: Int) -> Color {
    [Color(red: 0.91, green: 0.95, blue: 0.87), Color(red: 0.98, green: 0.94, blue: 0.82),
     Color(red: 0.98, green: 0.90, blue: 0.82), Color(red: 0.90, green: 0.94, blue: 0.97)][max(0, min(3, season))]
}

extension View {
    /// containerBackground on iOS 17+, a plain background before that.
    @ViewBuilder func widgetBackground<B: View>(@ViewBuilder _ content: () -> B) -> some View {
        if #available(iOSApplicationExtension 17.0, *) { containerBackground(for: .widget, content: content) }
        else { background(content()) }
    }
}

extension WidgetConfiguration {
    func edgeToEdge() -> some WidgetConfiguration {
        if #available(iOSApplicationExtension 17.0, *) { return contentMarginsDisabled() }
        else { return self }
    }
}

private struct Backdrop: View {
    let season: Int
    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            LinearGradient(colors: [paper, seasonTint(season)], startPoint: .top, endPoint: .bottom)
            IsoTile().frame(width: 86, height: 64).offset(x: 18, y: 14).opacity(0.9)
        }
    }
}

/// A small isometric plot with a house, echoing the app icon.
private struct IsoTile: View {
    var body: some View {
        Canvas { ctx, size in
            let w = size.width, h = size.height
            let top = Path { p in p.move(to: CGPoint(x: w * 0.5, y: h * 0.18)); p.addLine(to: CGPoint(x: w, y: h * 0.48)); p.addLine(to: CGPoint(x: w * 0.5, y: h * 0.78)); p.addLine(to: CGPoint(x: 0, y: h * 0.48)); p.closeSubpath() }
            let side = Path { p in p.move(to: CGPoint(x: 0, y: h * 0.48)); p.addLine(to: CGPoint(x: w * 0.5, y: h * 0.78)); p.addLine(to: CGPoint(x: w, y: h * 0.48)); p.addLine(to: CGPoint(x: w, y: h * 0.58)); p.addLine(to: CGPoint(x: w * 0.5, y: h * 0.88)); p.addLine(to: CGPoint(x: 0, y: h * 0.58)); p.closeSubpath() }
            ctx.fill(side, with: .color(Color(red: 0.89, green: 0.80, blue: 0.64)))
            ctx.fill(top, with: .color(Color(red: 0.62, green: 0.75, blue: 0.48)))
            let wall = Path(CGRect(x: w * 0.40, y: h * 0.30, width: w * 0.2, height: h * 0.2))
            ctx.fill(wall, with: .color(Color(red: 0.96, green: 0.93, blue: 0.86)))
            let roof = Path { p in p.move(to: CGPoint(x: w * 0.36, y: h * 0.32)); p.addLine(to: CGPoint(x: w * 0.5, y: h * 0.16)); p.addLine(to: CGPoint(x: w * 0.64, y: h * 0.32)); p.closeSubpath() }
            ctx.fill(roof, with: .color(Color(red: 0.80, green: 0.42, blue: 0.32)))
            ctx.fill(Path(ellipseIn: CGRect(x: w * 0.68, y: h * 0.26, width: w * 0.13, height: w * 0.13)), with: .color(Color(red: 0.36, green: 0.56, blue: 0.38)))
        }
    }
}

/// Drawn stand-in for the postcard until the game has saved a picture of the city.
private struct MiniTown: View {
    let season: Int
    let night: Bool
    var body: some View {
        Canvas { ctx, size in
            let grass: [Color] = [Color(red: 0.70, green: 0.81, blue: 0.55), Color(red: 0.72, green: 0.80, blue: 0.48),
                                  Color(red: 0.79, green: 0.76, blue: 0.50), Color(red: 0.93, green: 0.95, blue: 0.96)]
            let g = grass[max(0, min(3, season))]
            ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(g.opacity(0.85)))
            let tw = max(34, size.width / 7), th = tw / 2
            let cx = size.width / 2, cy = size.height / 2 - th * 1.6
            func pt(_ u: Double, _ v: Double, _ z: Double = 0) -> CGPoint { CGPoint(x: cx + (u - v) * tw / 2, y: cy + (u + v) * th / 2 - z) }
            func quad(_ a: CGPoint, _ b: CGPoint, _ c: CGPoint, _ d: CGPoint) -> Path { Path { p in p.move(to: a); p.addLine(to: b); p.addLine(to: c); p.addLine(to: d); p.closeSubpath() } }
            // tiles, with a cross of road
            for i in 0..<5 { for j in 0..<5 {
                let u = Double(i), v = Double(j)
                let road = i == 2 || j == 2
                let col = road ? Color(red: 0.55, green: 0.56, blue: 0.56) : ((i + j) % 2 == 0 ? g : g.opacity(0.8))
                ctx.fill(quad(pt(u, v), pt(u + 1, v), pt(u + 1, v + 1), pt(u, v + 1)), with: .color(col))
            } }
            // houses (painter's order: back to front)
            let roofs = [Color(red: 0.80, green: 0.42, blue: 0.32), Color(red: 0.45, green: 0.58, blue: 0.70), Color(red: 0.86, green: 0.62, blue: 0.36)]
            let spots: [(Double, Double, Int)] = [(0, 0, 0), (1, 0, 1), (3, 0, 2), (0, 1, 2), (3, 1, 0), (4, 1, 1), (0, 3, 1), (1, 4, 0), (3, 3, 2), (4, 4, 0)]
            for (k, s) in spots.sorted(by: { $0.0 + $0.1 < $1.0 + $1.1 }).enumerated() {
                let u = s.0 + 0.18, v = s.1 + 0.18, d = 0.64, hgt = th * (k % 3 == 1 ? 1.1 : 0.72)
                let wallL = quad(pt(u, v + d), pt(u + d, v + d), pt(u + d, v + d, hgt), pt(u, v + d, hgt))
                let wallR = quad(pt(u + d, v), pt(u + d, v + d), pt(u + d, v + d, hgt), pt(u + d, v, hgt))
                ctx.fill(wallL, with: .color(Color(red: 0.95, green: 0.92, blue: 0.85)))
                ctx.fill(wallR, with: .color(Color(red: 0.86, green: 0.82, blue: 0.74)))
                let r = roofs[s.2]
                let ridgeA = pt(u + d / 2, v, hgt + th * 0.55), ridgeB = pt(u + d / 2, v + d, hgt + th * 0.55)
                ctx.fill(quad(pt(u, v, hgt), ridgeA, ridgeB, pt(u, v + d, hgt)), with: .color(r.opacity(0.85)))
                ctx.fill(quad(ridgeA, pt(u + d, v, hgt), pt(u + d, v + d, hgt), ridgeB), with: .color(r))
                if night {
                    let w = pt(u + d * 0.5, v + d, hgt * 0.45)
                    ctx.fill(Path(CGRect(x: w.x - 3, y: w.y - 3, width: 5, height: 5)), with: .color(Color(red: 1, green: 0.85, blue: 0.5)))
                }
            }
            for (u, v) in [(4.5, 0.3), (1.6, 3.2), (4.3, 3.0), (0.4, 4.4)] {
                let p = pt(u, v, th * 0.7)
                ctx.fill(Path(ellipseIn: CGRect(x: p.x - th * 0.42, y: p.y - th * 0.42, width: th * 0.84, height: th * 0.84)),
                         with: .color(season == 2 ? Color(red: 0.85, green: 0.55, blue: 0.30) : Color(red: 0.36, green: 0.56, blue: 0.38)))
            }
            if night { ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Color(red: 0.08, green: 0.12, blue: 0.22).opacity(0.45))) }
        }
    }
}

private struct CityPicture: View {
    let image: UIImage?
    let city: CitySnapshot
    var body: some View {
        if let image { Image(uiImage: image).resizable().scaledToFill() }
        else { MiniTown(season: city.season, night: city.night) }
    }
}

private struct Stat: View {
    let icon: String
    let value: String
    let color: Color
    var body: some View {
        HStack(spacing: 5) {
            Image(systemName: icon).font(.system(size: 11, weight: .bold)).foregroundColor(color).frame(width: 14)
            Text(value).font(.system(size: 14, weight: .bold, design: .rounded)).foregroundColor(ink).monospacedDigit()
        }
    }
}

private struct Bar: View {
    let frac: Double
    var color: Color = gold
    var track: Color = chip
    var height: CGFloat = 5
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(track)
                Capsule().fill(color).frame(width: max(height, g.size.width * min(1, max(0, frac))))
            }
        }
        .frame(height: height)
    }
}

/// Little pill laid over the postcard picture.
private struct PhotoChip: View {
    let text: String
    var body: some View {
        Text(text).font(.system(size: 11, weight: .bold)).foregroundColor(ink)
            .padding(.horizontal, 8).padding(.vertical, 4)
            .background(Capsule().fill(Color.white.opacity(0.86)))
    }
}

private let shade = LinearGradient(colors: [.black.opacity(0), .black.opacity(0.55)], startPoint: .center, endPoint: .bottom)

// MARK: - 1. city stats (the original widget)

struct SmallView: View {
    let c: CitySnapshot
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("LITTLE HORIZON").font(.system(size: 10, weight: .heavy)).foregroundColor(muted)
                Spacer()
                Text(c.seasonEmoji).font(.system(size: 13))
            }
            Text(c.empty ? (c.tr ? "Şehrini kur" : "Build your city") : c.stageName)
                .font(.system(size: 22, weight: .regular, design: .serif)).foregroundColor(ink).lineLimit(1).minimumScaleFactor(0.7)
            Spacer(minLength: 2)
            Stat(icon: "person.2.fill", value: short(c.pop), color: popBlue)
            Stat(icon: "circle.fill", value: short(c.gold), color: gold)
            Stat(icon: "face.smiling.inverse", value: "\(c.happy)%", color: moodColor(c.happy))
        }
    }
}

struct MediumView: View {
    let c: CitySnapshot
    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            VStack(alignment: .leading, spacing: 4) {
                Text("LITTLE HORIZON").font(.system(size: 10, weight: .heavy)).foregroundColor(muted)
                Text(c.empty ? (c.tr ? "Şehrini kur" : "Build your city") : c.stageName)
                    .font(.system(size: 26, weight: .regular, design: .serif)).foregroundColor(ink).lineLimit(1).minimumScaleFactor(0.7)
                Text("\(c.seasonEmoji) \(c.seasonName) · \(c.dayText)")
                    .font(.system(size: 12, weight: .semibold)).foregroundColor(muted)
                Spacer(minLength: 0)
                if !c.goalTitle.isEmpty {
                    Text(c.goalTitle).font(.system(size: 11, weight: .bold)).foregroundColor(ink).lineLimit(1)
                    Bar(frac: c.goalFrac).frame(maxWidth: 130)
                } else if !c.city.isEmpty { Text(c.city).font(.system(size: 11, weight: .bold)).foregroundColor(green) }
            }
            Spacer(minLength: 0)
            VStack(alignment: .leading, spacing: 7) {
                Stat(icon: "person.2.fill", value: short(c.pop), color: popBlue)
                Stat(icon: "circle.fill", value: short(c.gold), color: gold)
                Stat(icon: "arrow.up.right", value: (c.net >= 0 ? "+" : "") + short(c.net) + (c.tr ? "/dk" : "/min"), color: c.net >= 0 ? green : .red)
                Stat(icon: "face.smiling.inverse", value: "\(c.happy)%", color: moodColor(c.happy))
                if c.tourists > 0 { Stat(icon: "camera.fill", value: short(c.tourists), color: Color(red: 0.90, green: 0.56, blue: 0.48)) }
            }
            .padding(.trailing, 6)
        }
    }
}

struct CityRoot: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        let content = Group {
            if family == .systemMedium { MediumView(c: entry.city) } else { SmallView(c: entry.city) }
        }
        if #available(iOSApplicationExtension 17.0, *) {
            content.widgetBackground { Backdrop(season: entry.city.season) }.widgetURL(URL(string: "littlehorizon://city"))
        } else {
            content.padding(14).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(Backdrop(season: entry.city.season)).widgetURL(URL(string: "littlehorizon://city"))
        }
    }
}

struct LittleHorizonCityWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "LittleHorizonCity", provider: Provider()) { entry in CityRoot(entry: entry) }
            .configurationDisplayName(L10n.tr ? "Şehrim" : "My City")
            .description(L10n.tr ? "Nüfus, altın, mutluluk ve sıradaki hedef." : "Population, gold, happiness and your next goal.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - 2. postcard: a real picture of the player's city

private struct PostcardSmall: View {
    let e: Entry
    var body: some View {
        let c = e.city
        ZStack(alignment: .bottomLeading) {
            shade
            VStack(alignment: .leading, spacing: 1) {
                Text(c.stageName).font(.system(size: 21, weight: .regular, design: .serif)).foregroundColor(.white).lineLimit(1).minimumScaleFactor(0.7)
                Text("\(short(c.pop)) \(c.s("pop", "nüfus", "residents")) · \(c.happy)%")
                    .font(.system(size: 11, weight: .semibold)).foregroundColor(.white.opacity(0.9)).lineLimit(1)
            }
            .padding(12)
        }
        .overlay(alignment: .topTrailing) { PhotoChip(text: c.fest ? "🎉" : c.seasonEmoji).padding(10) }
    }
}

private struct PostcardMedium: View {
    let e: Entry
    var body: some View {
        let c = e.city
        ZStack(alignment: .bottomLeading) {
            shade
            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 1) {
                    Text(c.stageName).font(.system(size: 25, weight: .regular, design: .serif)).foregroundColor(.white).lineLimit(1)
                    Text(c.city.isEmpty ? "Little Horizon" : c.city).font(.system(size: 11, weight: .semibold)).foregroundColor(.white.opacity(0.85)).lineLimit(1)
                }
                Spacer(minLength: 8)
                HStack(spacing: 6) {
                    PhotoChip(text: "👥 \(short(c.pop))")
                    PhotoChip(text: "😊 \(c.happy)%")
                }
            }
            .padding(14)
        }
        .overlay(alignment: .topLeading) {
            HStack(spacing: 6) {
                PhotoChip(text: "\(c.seasonEmoji) \(c.dayText)")
                if c.fest { PhotoChip(text: c.tr ? "🎉 Festival" : "🎉 Festival") }
            }
            .padding(12)
        }
    }
}

private struct PostcardLarge: View {
    let e: Entry
    var body: some View {
        let c = e.city
        VStack(spacing: 0) {
            ZStack(alignment: .bottomLeading) {
                CityPicture(image: e.square ?? e.wide, city: c)
                    .frame(maxWidth: .infinity).frame(height: 196).clipped()
                shade.frame(height: 196)
                VStack(alignment: .leading, spacing: 1) {
                    Text(c.stageName).font(.system(size: 27, weight: .regular, design: .serif)).foregroundColor(.white)
                    Text("\(c.seasonEmoji) \(c.seasonName) · \(c.dayText)").font(.system(size: 12, weight: .semibold)).foregroundColor(.white.opacity(0.9))
                }
                .padding(14)
            }
            .overlay(alignment: .topTrailing) { if c.fest { PhotoChip(text: "🎉 Festival").padding(12) } }

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Stat(icon: "person.2.fill", value: short(c.pop), color: popBlue)
                    Spacer(minLength: 4)
                    Stat(icon: "circle.fill", value: short(c.gold), color: gold)
                    Spacer(minLength: 4)
                    Stat(icon: "arrow.up.right", value: (c.net >= 0 ? "+" : "") + short(c.net), color: c.net >= 0 ? green : .red)
                    Spacer(minLength: 4)
                    Stat(icon: "face.smiling.inverse", value: "\(c.happy)%", color: moodColor(c.happy))
                }
                if !c.goalTitle.isEmpty {
                    VStack(alignment: .leading, spacing: 5) {
                        HStack {
                            Text(c.s("goal", "Hedef", "Goal").uppercased()).font(.system(size: 9, weight: .heavy)).foregroundColor(muted)
                            Spacer()
                            Text("\(short(c.goalA))/\(short(c.goalB))").font(.system(size: 10, weight: .bold, design: .rounded)).foregroundColor(muted).monospacedDigit()
                        }
                        Text(c.goalTitle).font(.system(size: 13, weight: .bold)).foregroundColor(ink).lineLimit(1)
                        Bar(frac: c.goalFrac)
                    }
                }
                if !c.memText.isEmpty {
                    HStack(spacing: 9) {
                        Text(c.memE).font(.system(size: 15)).frame(width: 28, height: 28).background(Circle().fill(Color.white))
                        VStack(alignment: .leading, spacing: 1) {
                            Text(c.memText).font(.system(size: 12, weight: .semibold)).foregroundColor(ink).lineLimit(1)
                            Text(c.tr ? "\(c.memDay). gün" : "Day \(c.memDay)").font(.system(size: 10, weight: .semibold)).foregroundColor(muted)
                        }
                    }
                }
                Spacer(minLength: 0)
                HStack {
                    StreakLabel(c: c)
                    if !c.tasks.isEmpty {
                        Text("· \(c.tasksDone)/\(c.tasks.count)").font(.system(size: 12, weight: .bold)).foregroundColor(muted)
                    }
                    Spacer(minLength: 6)
                    if !c.market.isEmpty { MarketLabel(c: c) }
                }
            }
            .padding(.horizontal, 16).padding(.top, 12).padding(.bottom, 10)
        }
    }
}

struct PostcardRoot: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        Group {
            switch family {
            case .systemLarge: PostcardLarge(e: entry)
            case .systemMedium: PostcardMedium(e: entry)
            default: PostcardSmall(e: entry)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .widgetBackground {
            if family == .systemLarge { LinearGradient(colors: [paper, seasonTint(entry.city.season)], startPoint: .top, endPoint: .bottom) }
            else { CityPicture(image: family == .systemMedium ? (entry.wide ?? entry.square) : (entry.square ?? entry.wide), city: entry.city) }
        }
        .widgetURL(URL(string: "littlehorizon://city"))
    }
}

struct LittleHorizonPostcardWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "LittleHorizonPostcard", provider: Provider()) { entry in PostcardRoot(entry: entry) }
            .configurationDisplayName(L10n.tr ? "Kartpostal" : "Postcard")
            .description(L10n.tr ? "Şehrinin bıraktığın andaki hâli; gece ışıklarıyla, kışın karıyla." : "Your city just as you left it, lights at night and snow in winter.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
            .edgeToEdge()
    }
}

// MARK: - 3. today: daily tasks, streak and market

private struct Ring: View {
    let frac: Double
    let label: String
    var size: CGFloat = 64
    var body: some View {
        ZStack {
            Circle().stroke(chip, lineWidth: 7)
            Circle().trim(from: 0, to: max(0.001, min(1, frac))).stroke(green, style: StrokeStyle(lineWidth: 7, lineCap: .round)).rotationEffect(.degrees(-90))
            Text(label).font(.system(size: size * 0.3, weight: .bold, design: .rounded)).foregroundColor(ink).monospacedDigit()
        }
        .frame(width: size, height: size)
    }
}

private struct StreakLabel: View {
    let c: CitySnapshot
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "flame.fill").font(.system(size: 11, weight: .bold)).foregroundColor(flame)
            Text(c.streakText).font(.system(size: 12, weight: .bold)).foregroundColor(ink).lineLimit(1).minimumScaleFactor(0.8)
        }
    }
}

private struct MarketLabel: View {
    let c: CitySnapshot
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "chart.line.uptrend.xyaxis").font(.system(size: 10, weight: .bold)).foregroundColor(Color(red: 0.54, green: 0.35, blue: 0.12))
            Text(c.marketText).font(.system(size: 11, weight: .bold)).foregroundColor(Color(red: 0.54, green: 0.35, blue: 0.12)).lineLimit(1)
        }
        .padding(.horizontal, 7).padding(.vertical, 3)
        .background(Capsule().fill(Color(red: 0.98, green: 0.91, blue: 0.78)))
    }
}

private struct TodaySmall: View {
    let c: CitySnapshot
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(c.s("today", "Bugün", "Today").uppercased()).font(.system(size: 10, weight: .heavy)).foregroundColor(muted)
                Spacer()
                Image(systemName: "flame.fill").font(.system(size: 11)).foregroundColor(flame)
                Text("\(c.streak)").font(.system(size: 13, weight: .bold, design: .rounded)).foregroundColor(ink)
            }
            Spacer(minLength: 0)
            HStack {
                Spacer()
                Ring(frac: c.tasks.isEmpty ? 0 : Double(c.tasksDone) / Double(c.tasks.count), label: "\(c.tasksDone)/\(max(c.tasks.count, 3))", size: 66)
                Spacer()
            }
            Spacer(minLength: 0)
            if !c.market.isEmpty { HStack { Spacer(); MarketLabel(c: c); Spacer() } }
        }
    }
}

private struct TodayMedium: View {
    let c: CitySnapshot
    var body: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 8) {
                Text(c.s("today", "Bugün", "Today").uppercased()).font(.system(size: 10, weight: .heavy)).foregroundColor(muted)
                Ring(frac: c.tasks.isEmpty ? 0 : Double(c.tasksDone) / Double(c.tasks.count), label: "\(c.tasksDone)/\(max(c.tasks.count, 3))", size: 58)
                StreakLabel(c: c)
            }
            .frame(width: 96, alignment: .leading)
            VStack(alignment: .leading, spacing: 8) {
                ForEach(Array(c.tasks.prefix(3).enumerated()), id: \.offset) { _, tk in
                    HStack(spacing: 8) {
                        Image(systemName: tk.complete ? "checkmark.circle.fill" : "circle")
                            .font(.system(size: 15, weight: .semibold)).foregroundColor(tk.complete ? green : muted.opacity(0.6))
                        VStack(alignment: .leading, spacing: 3) {
                            Text(tk.title).font(.system(size: 12, weight: .semibold)).foregroundColor(tk.complete ? muted : ink)
                                .strikethrough(tk.done, color: muted).lineLimit(1)
                            if !tk.complete { Bar(frac: Double(tk.a) / Double(tk.b), height: 4) }
                        }
                    }
                }
                if c.tasks.isEmpty { Text(c.tr ? "Oyunu aç, bugünün görevleri gelsin." : "Open the game for today's tasks.").font(.system(size: 12, weight: .semibold)).foregroundColor(muted) }
                Spacer(minLength: 0)
                if !c.market.isEmpty { MarketLabel(c: c) }
            }
        }
    }
}

struct TodayRoot: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        let content = Group {
            if family == .systemMedium { TodayMedium(c: entry.city) } else { TodaySmall(c: entry.city) }
        }
        let bg = LinearGradient(colors: [paper, Color(red: 0.99, green: 0.94, blue: 0.86)], startPoint: .top, endPoint: .bottom)
        if #available(iOSApplicationExtension 17.0, *) {
            content.widgetBackground { bg }.widgetURL(URL(string: "littlehorizon://daily"))
        } else {
            content.padding(14).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).background(bg).widgetURL(URL(string: "littlehorizon://daily"))
        }
    }
}

struct LittleHorizonTodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "LittleHorizonToday", provider: Provider()) { entry in TodayRoot(entry: entry) }
            .configurationDisplayName(L10n.tr ? "Bugün" : "Today")
            .description(L10n.tr ? "Günlük görevler, serin ve bugünün pazarı." : "Daily tasks, your streak and today's market.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - 4. lock screen

struct LockRoot: View {
    @Environment(\.widgetFamily) var family
    let entry: Entry
    var body: some View {
        let c = entry.city
        Group {
            switch family {
            case .accessoryCircular:
                Gauge(value: c.tasks.isEmpty ? 0 : Double(c.tasksDone) / Double(c.tasks.count)) {
                    Image(systemName: "flame.fill")
                } currentValueLabel: {
                    VStack(spacing: -1) {
                        Image(systemName: "flame.fill").font(.system(size: 10, weight: .bold))
                        Text("\(c.streak)").font(.system(size: 16, weight: .bold, design: .rounded))
                    }
                }
                .gaugeStyle(.accessoryCircularCapacity)
                .widgetURL(URL(string: "littlehorizon://daily"))
            case .accessoryInline:
                Text("\(c.seasonEmoji) \(c.stageName) · \(short(c.pop)) · \(c.happy)%")
                    .widgetURL(URL(string: "littlehorizon://city"))
            default:
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Image(systemName: "house.fill").font(.system(size: 11, weight: .bold))
                        Text("\(c.stageName) · \(c.dayText)").font(.system(size: 13, weight: .bold)).lineLimit(1)
                    }
                    HStack(spacing: 8) {
                        Label(short(c.pop), systemImage: "person.2.fill")
                        Label(short(c.gold), systemImage: "circle.fill")
                        Label("\(c.happy)%", systemImage: "face.smiling")
                    }
                    .font(.system(size: 11, weight: .semibold)).labelStyle(TightLabel())
                    if !c.goalTitle.isEmpty {
                        Gauge(value: c.goalFrac) { Text(c.goalTitle) }
                            .gaugeStyle(.accessoryLinearCapacity)
                            .font(.system(size: 10, weight: .semibold))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .widgetURL(URL(string: "littlehorizon://goal"))
            }
        }
        .widgetBackground {
            if family == .accessoryCircular { AccessoryWidgetBackground() } else { Color.clear }
        }
    }
}

private struct TightLabel: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 2) { configuration.icon.font(.system(size: 9, weight: .bold)); configuration.title }
    }
}

struct LittleHorizonLockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "LittleHorizonLock", provider: Provider()) { entry in LockRoot(entry: entry) }
            .configurationDisplayName("Little Horizon")
            .description(L10n.tr ? "Kilit ekranında şehrin, hedefin ve günlük serin." : "Your city, goal and daily streak on the Lock Screen.")
            .supportedFamilies([.accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

// MARK: - bundle

enum L10n {
    /// Widget gallery strings follow the device language (the game may not have run yet).
    static var tr: Bool { Locale.preferredLanguages.first?.hasPrefix("tr") == true }
}

@main
struct LittleHorizonWidgets: WidgetBundle {
    var body: some Widget {
        LittleHorizonPostcardWidget()
        LittleHorizonCityWidget()
        LittleHorizonTodayWidget()
        LittleHorizonLockWidget()
    }
}
