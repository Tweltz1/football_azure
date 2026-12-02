// Runs Apple Vision on fridge / pantry photos the same way the app does (whole photo + overlapping tiles,
// plus text on labels) and prints JSON, so the label map in src/lib/pantry.ts can be checked on real photos.
// Usage: swift probe.swift [--labels] photo1.jpg photo2.jpg ...
import Foundation
import Vision
import CoreImage

func classify(_ image: CGImage, _ rect: CGRect?) -> [String: Float] {
  let req = VNClassifyImageRequest()
  if let r = rect { req.regionOfInterest = r }
  let handler = VNImageRequestHandler(cgImage: image, options: [:])
  try? handler.perform([req])
  var out: [String: Float] = [:]
  for o in req.results ?? [] where o.confidence >= 0.1 { out[o.identifier] = o.confidence }
  return out
}

func tiles() -> [CGRect?] {
  var t: [CGRect?] = [nil]
  for n in [2, 3, 4] {
    let size = 1.0 / Double(n) * 1.3
    for i in 0..<n { for j in 0..<n {
      let x = min(max(0, Double(i) / Double(n) - 0.15 / Double(n)), 1 - size)
      let y = min(max(0, Double(j) / Double(n) - 0.15 / Double(n)), 1 - size)
      t.append(CGRect(x: x, y: y, width: min(size, 1), height: min(size, 1)))
    } }
  }
  return t
}

var args = Array(CommandLine.arguments.dropFirst())
if args.first == "--labels" {
  args.removeFirst()
  let ids = (try? VNClassifyImageRequest().supportedIdentifiers()) ?? []
  print("LABELS " + ids.joined(separator: ","))
}
var results: [[String: Any]] = []
for path in args {
  guard let ci = CIImage(contentsOf: URL(fileURLWithPath: path)),
        let cg = CIContext().createCGImage(ci, from: ci.extent) else { continue }
  var best: [String: Float] = [:]
  var hits: [String: Int] = [:]
  var rects = tiles()
  let objects = VNGenerateObjectnessBasedSaliencyImageRequest()
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([objects])
  for o in ((objects.results?.first as? VNSaliencyImageObservation)?.salientObjects ?? []).prefix(12) {
    let b = o.boundingBox.insetBy(dx: -o.boundingBox.width * 0.15, dy: -o.boundingBox.height * 0.15)
      .intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
    if b.width > 0.05 && b.height > 0.05 { rects.append(b) }
  }
  for r in rects {
    for (k, v) in classify(cg, r) { best[k] = max(best[k] ?? 0, v); hits[k, default: 0] += 1 }
  }
  let text = VNRecognizeTextRequest()
  text.recognitionLevel = .accurate
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([text])
  let lines = (text.results ?? []).compactMap { $0.topCandidates(1).first?.string }
  let labels = best.sorted { $0.value > $1.value }.prefix(40).map { ["label": $0.key, "conf": Double($0.value), "tiles": hits[$0.key] ?? 0] }
  results.append(["file": (path as NSString).lastPathComponent, "labels": labels, "text": lines])
}
let data = try! JSONSerialization.data(withJSONObject: results, options: [.prettyPrinted, .sortedKeys])
print(String(data: data, encoding: .utf8)!)
