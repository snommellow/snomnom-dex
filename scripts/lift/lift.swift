import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers
// lift <out dir> <list>: cuts out who is on a card. A line of the list is: name, picture, the official pictures of who it is (with | between them, or -),
// and where the picture on the card is (left,top,right,bottom, or - when it fills the card), with tabs between them.
// It tries many outlines, and takes the one that is most like the Pokémon that should be there, in its shape and in its colours.
// Says for each where the picture begins, where the writing begins, in percent from above, and how unlike it is, in hundredths.
let W = 288, H = 403
struct Look { let print: VNFeaturePrintObservation; let colors: [Double] }
func load(_ path: String) -> CGImage? { guard let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil) else { return nil }; return CGImageSourceCreateImageAtIndex(s, 0, nil) }
/** Its dots, four numbers each. */
func dots(_ img: CGImage, _ w: Int, _ h: Int) -> [UInt8] {
  var px = [UInt8](repeating: 0, count: w * h * 4)
  px.withUnsafeMutableBytes { b in let c = CGContext(data: b.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!; c.interpolationQuality = .medium; c.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h)) }
  return px
}
func image(_ px: [UInt8], _ w: Int, _ h: Int) -> CGImage { CGImage(width: w, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: CGDataProvider(data: CFDataCreate(nil, px, px.count)!)!, decode: nil, shouldInterpolate: true, intent: .defaultIntent)! }
/** What is in the mask, alone on white, and which colours it has. */
func look(_ px: [UInt8], _ w: Int, _ h: Int, _ on: (Int) -> Bool) -> Look? {
  var x0 = w, x1 = -1, y0 = h, y1 = -1
  for y in 0..<h { for x in 0..<w where on(y * w + x) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) } }
  if x1 - x0 < 6 || y1 - y0 < 6 { return nil }
  let side = max(x1 - x0, y1 - y0) + 9, ox = (x0 + x1 - side) / 2, oy = (y0 + y1 - side) / 2
  var sq = [UInt8](repeating: 255, count: side * side * 4), colors = [Double](repeating: 0, count: 125), n = 0.0
  for y in y0...y1 { for x in x0...x1 { let i = y * w + x; if !on(i) { continue }
    let j = ((y - oy) * side + x - ox) * 4, r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; sq[j] = r; sq[j + 1] = g; sq[j + 2] = b
    // Shared between the two nearest of every colour, so that a little more light is not another one.
    let f = [r, g, b].map { Double($0) / 255 * 4 }, lo = f.map { min(3, Int($0)) }
    for k in 0..<8 { var part = 1.0, at = 0; for c in 0..<3 { let up = (k >> c) & 1, t = f[c] - Double(lo[c]); part *= up == 1 ? t : 1 - t; at = at * 5 + lo[c] + up }; colors[at] += part }
    n += 1 } }
  let ask = VNGenerateImageFeaturePrintRequest(); ask.imageCropAndScaleOption = .scaleFill
  try? VNImageRequestHandler(cgImage: image(sq, side, side)).perform([ask])
  guard let p = ask.results?.first as? VNFeaturePrintObservation else { return nil }
  return Look(print: p, colors: colors.map { $0 / n })
}
var known: [String: Look] = [:]
func official(_ path: String) -> Look? {
  if let k = known[path] { return k }
  guard let img = load(path) else { return nil }
  let w = 240, h = max(1, 240 * img.height / img.width), px = dots(img, w, h)
  guard let l = look(px, w, h, { px[$0 * 4 + 3] > 128 }) else { return nil }
  known[path] = l; return l
}
struct Try { let how: Int; let crop: CGRect; let which: IndexSet; let result: VNInstanceMaskObservation; let handler: VNImageRequestHandler; let score: Double; let part: Double }
let out = URL(fileURLWithPath: CommandLine.arguments[1])
for line in (try! String(contentsOfFile: CommandLine.arguments[2], encoding: .utf8)).split(separator: "\n") { autoreleasepool {
  let part = line.split(separator: "\t").map(String.init), name = part[0]
  guard let img = load(part[1]) else { print("\(name) none"); return }
  let who = part[2] == "-" ? [] : part[2].split(separator: "|").compactMap { official(String($0)) }
  let box = part[3] == "-" ? nil : part[3].split(separator: ",").map { Double($0)! }
  let words = VNRecognizeTextRequest(); words.recognitionLevel = .fast
  try? VNImageRequestHandler(cgImage: img).perform([words])
  var cuts: [(Int, CGRect)] = []
  if let b = box {
    let r = CGRect(x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1])
    cuts = [(Int(b[1] * 100), r), (Int(b[1] * 100), r.insetBy(dx: r.width * 0.08, dy: r.height * 0.05)), (Int(b[1] * 100), CGRect(x: r.minX, y: r.minY, width: r.width * 0.72, height: r.height)), (Int(b[1] * 100), CGRect(x: r.minX + r.width * 0.28, y: r.minY, width: r.width * 0.72, height: r.height)),
      (Int(b[1] * 100), CGRect(x: 0.02, y: b[1], width: 0.96, height: 0.6 - b[1])), (0, CGRect(x: 0, y: 0, width: 1, height: 1)), (Int(b[1] * 100), CGRect(x: 0.06, y: b[1], width: 0.88, height: 0.72 - b[1]))]
  } else {
    cuts = [(0, CGRect(x: 0, y: 0, width: 1, height: 1)), (10, CGRect(x: 0.06, y: 0.1, width: 0.88, height: 0.84)), (10, CGRect(x: 0.05, y: 0.1, width: 0.9, height: 0.62)), (11, CGRect(x: 0.07, y: 0.11, width: 0.86, height: 0.48)), (13, CGRect(x: 0.14, y: 0.13, width: 0.72, height: 0.4)), (20, CGRect(x: 0.05, y: 0.2, width: 0.9, height: 0.55))]
  }
  // How far the picture goes: beyond it is the frame, and nobody is cut off there.
  let edge = box.map { CGRect(x: $0[0], y: $0[1], width: $0[2] - $0[0], height: $0[3] - $0[1]) } ?? CGRect(x: 0.03, y: 0.03, width: 0.94, height: 0.94)
  var best: Try?
  // Somebody who fills the card from edge to edge breaks the rules below: when nobody was found, it is looked at again without them.
  let wide = box == nil ? [(10, CGRect(x: 0.05, y: 0.09, width: 0.9, height: 0.88)), (10, CGRect(x: 0.04, y: 0.1, width: 0.92, height: 0.72)), (10, CGRect(x: 0.04, y: 0.1, width: 0.92, height: 0.55)), (28, CGRect(x: 0.04, y: 0.28, width: 0.92, height: 0.6)), (10, CGRect(x: 0.04, y: 0.1, width: 0.66, height: 0.6)), (10, CGRect(x: 0.3, y: 0.1, width: 0.66, height: 0.6)), (4, CGRect(x: 0.04, y: 0.03, width: 0.92, height: 0.6))] : []
  let every = cuts.map { (false, $0) } + (cuts + wide).map { (true, $0) }
  for (n, (free, (how, c))) in every.enumerated() {
    if free, let b = best { if n == cuts.count, !(b.score > 1.25 && b.part < 0.1) { break }; if b.score < 0.7 { break } }
    // The first ones are enough when it is them beyond doubt.
    if n > 1, !free, let b = best, !who.isEmpty, b.score < 0.62 { break }
    if n > 0, !free, who.isEmpty, best != nil { break }
    guard let piece = img.cropping(to: CGRect(x: (c.minX * CGFloat(img.width)).rounded(), y: (c.minY * CGFloat(img.height)).rounded(), width: (c.width * CGFloat(img.width)).rounded(), height: (c.height * CGFloat(img.height)).rounded())) else { continue }
    let handler = VNImageRequestHandler(cgImage: piece), ask = VNGenerateForegroundInstanceMaskRequest(); try? handler.perform([ask])
    guard let r = ask.results?.first else { continue }
    let mask = r.instanceMask; CVPixelBufferLockBaseAddress(mask, .readOnly); defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
    let mw = CVPixelBufferGetWidth(mask), mh = CVPixelBufferGetHeight(mask), row = CVPixelBufferGetBytesPerRow(mask), p = CVPixelBufferGetBaseAddress(mask)!.assumingMemoryBound(to: UInt8.self)
    let w = 220, h = max(1, 220 * piece.height / piece.width), px = dots(piece, w, h)
    var label = [UInt8](repeating: 0, count: w * h), size = [Int: Int]()
    for y in 0..<h { for x in 0..<w { let v = p[min(mh - 1, y * mh / h) * row + min(mw - 1, x * mw / w)]; label[y * w + x] = v; if v > 0 { size[Int(v), default: 0] += 1 } } }
    let large = size.sorted { $0.value > $1.value }.prefix(4).map { $0.key }
    var sets: [IndexSet] = [r.allInstances]
    if !who.isEmpty { sets += large.map { IndexSet(integer: $0) }; for a in 0..<large.count { for b in (a + 1)..<max(a + 1, large.count) { sets.append(IndexSet([large[a], large[b]])) } } }
    for which in Set(sets) {
      var on = [Bool](repeating: false, count: 256); for i in which { on[i] = true }
      var x0 = w, x1 = -1, y0 = h, y1 = -1
      var sum = 0.0, rim = 0.0, rims = 0.0, cutOff = 0.0, head = 0.0, foot = 0.0
      for y in 0..<h { let fy = c.minY + (Double(y) + 0.5) / Double(h) * c.height; for x in 0..<w { let v = on[Int(label[y * w + x])] ? 1.0 : 0.0; sum += v; if v > 0 { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) }
        if fy > 0.03 && fy < 0.085 { head += v }; if fy > 0.88 && fy < 0.95 { foot += v }
        if x < 4 || x >= w - 4 || y < 4 || y >= h - 4 { rim += v; rims += 1 }
        // Where it was cut off, though the card goes on there.
        if v > 0 { if x == 0 && c.minX > edge.minX + 0.02 || x == w - 1 && c.maxX < edge.maxX - 0.02 || y == 0 && c.minY > edge.minY + 0.02 || y == h - 1 && c.maxY < edge.maxY - 0.02 { cutOff += 1 } } } }
      if ProcessInfo.processInfo.environment["TRIES"] != nil { print("  \(name) \(n) \(which.map { $0 }) all \(sum / Double(w * h)) rim \(rim / rims) head \(head / (Double(w * h) / Double(c.height) * 0.055)) cut \(cutOff / max(1, sum.squareRoot()))") }
      let all: Double = sum / Double(w * h), cards: Double = all * Double(c.width) * Double(c.height), perCard: Double = Double(w * h) / Double(c.height)
      // The name above and the small print below are nobody, and nobody is all there is.
      if free ? all < 0.03 || all > 0.93 : all < 0.02 || all > (box == nil ? 0.68 : 0.8) || head / (perCard * 0.055) > 0.3 || foot / (perCard * 0.07) > 0.6 || rim / rims > 0.66 { continue }
      // A line of writing is nobody either.
      if Double(x1 - x0 + 1) > 3.2 * Double(max(1, y1 - y0 + 1)), Double(y1 - y0) / Double(h) * Double(c.height) < 0.13 { continue }
      var score = 1.0
      if !who.isEmpty, let l = look(px, w, h, { on[Int(label[$0])] }) {
        score = who.map { o in
          var d: Float = 0; try? o.print.computeDistance(&d, to: l.print)
          var same = 0.0; for i in 0..<125 { same += min(o.colors[i], l.colors[i]) }
          return Double(d) + 0.45 * (1 - same)
        }.min()!
      }
      let small: Double = max(0, 0.05 - cards) * 5
      if free { score += 0.25 * min(1, head / (perCard * 0.055)) + 0.2 * min(1, foot / (perCard * 0.07)) + max(0, all - 0.7) * 1.5 }
      score += 0.12 * rim / rims + 0.3 * min(1, cutOff / sum.squareRoot()) + small
      if best == nil || score < best!.score { best = Try(how: how, crop: c, which: which, result: r, handler: handler, score: score, part: cards) }
    }
  }
  // Where the writing under the picture begins.
  var under = 1.0
  for t in words.results ?? [] { let b = t.boundingBox, top = 1 - Double(b.maxY); if b.width > 0.16, top > 0.42, top < under { under = top } }
  // Something small that hardly looks like them is a thing beside them.
  if let b = best, b.score > 1.25, b.part < (box == nil ? 0.045 : 0.012) { best = nil }
  guard let b = best, let mask = try? b.result.generateScaledMaskForImage(forInstances: b.which, from: b.handler) else { print("\(name) none"); return }
  CVPixelBufferLockBaseAddress(mask, .readOnly); defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
  let w = CVPixelBufferGetWidth(mask), h = CVPixelBufferGetHeight(mask), row = CVPixelBufferGetBytesPerRow(mask) / 4, p = CVPixelBufferGetBaseAddress(mask)!.assumingMemoryBound(to: Float.self), c = b.crop
  var px = [UInt8](repeating: 0, count: W * H * 4)
  for y in 0..<H { for x in 0..<W {
    let x0 = (Double(x) / Double(W) - c.minX) / c.width * Double(w), x1 = (Double(x + 1) / Double(W) - c.minX) / c.width * Double(w), y0 = (Double(y) / Double(H) - c.minY) / c.height * Double(h), y1 = (Double(y + 1) / Double(H) - c.minY) / c.height * Double(h)
    if x1 <= 0 || y1 <= 0 || x0 >= Double(w) || y0 >= Double(h) { continue }
    var t: Float = 0, n: Float = 0
    for j in max(0, Int(y0))...min(h - 1, max(Int(y0), Int(y1.rounded(.up)) - 1)) { for i in max(0, Int(x0))...min(w - 1, max(Int(x0), Int(x1.rounded(.up)) - 1)) { t += p[j * row + i]; n += 1 } }
    px[(y * W + x) * 4] = UInt8(max(0, min(255, t / max(1, n) * 255)))
  } }
  let d = CGImageDestinationCreateWithURL(out.appendingPathComponent(name + ".png") as CFURL, UTType.png.identifier as CFString, 1, nil)!; CGImageDestinationAddImage(d, image(px, W, H), nil); CGImageDestinationFinalize(d)
  print("\(name) \(b.how) \(under < 1 ? Int(under * 100) : 58) \(Int(b.score * 100))")
} }
