// Runs Apple Vision on fridge / pantry photos the same way the app does (whole photo + overlapping tiles,
// plus text on labels) and prints JSON, so the label map in src/lib/pantry.ts can be checked on real photos.
// Usage: swift probe.swift [--labels] [--namer dir] photo1.jpg photo2.jpg ...
// --namer dir: also our trained food namer (namer.f32 + labels.json from tools/food-namer), as labels "fn:<food>".
//   With FoodEncoder.mlmodelc in that folder, the namer reads TinyCLIP embeddings from it instead of Apple's feature print.
// --eval dir: instead of photos, name every picture in dir/<label>/*.jpg (the namer's test crops) and print accuracy,
//   to check that the phone's Core ML path scores like the Python training did.
import Foundation
import Vision
import CoreImage
import CoreML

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

// Our food namer: softmax over Apple's feature print (revision 2) of each part of the photo.
struct Namer {
  let labels: [String]
  let w: [Float]  // (inputs + 1) x kinds, last row bias
  let inputs: Int
  let hidden: [Float]?  // optional small net: (dims + 1) x inputs, ReLU
  let dims: Int
  init?(dir: String) {
    func floats(_ name: String) -> [Float]? {
      (try? Data(contentsOf: URL(fileURLWithPath: dir + "/" + name))).map { d in d.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) } }
    }
    guard let l = try? JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: dir + "/labels.json"))) as? [[String: Any]],
          let ww = floats("namer.f32") else { return nil }
    labels = l.compactMap { $0["label"] as? String }
    w = ww
    let n = ww.count / labels.count - 1
    let h = floats("hidden.f32")
    inputs = n
    hidden = h
    dims = h.map { $0.count / n - 1 } ?? n
    let enc = URL(fileURLWithPath: dir + "/FoodEncoder.mlmodelc")
    encoder = FileManager.default.fileExists(atPath: enc.path) ? (try? VNCoreMLModel(for: MLModel(contentsOf: enc))) : nil
  }
  let encoder: VNCoreMLModel?
  func features(_ image: CGImage, _ rect: CGRect?) -> [Float]? {
    if let encoder {
      let req = VNCoreMLRequest(model: encoder)
      req.imageCropAndScaleOption = .scaleFill
      if let r = rect { req.regionOfInterest = r }
      try? VNImageRequestHandler(cgImage: image, options: [:]).perform([req])
      guard let a = (req.results?.first as? VNCoreMLFeatureValueObservation)?.featureValue.multiArrayValue, a.count == dims else { return nil }
      return (0..<dims).map { a[$0].floatValue }
    }
    let req = VNGenerateImageFeaturePrintRequest()
    req.revision = VNGenerateImageFeaturePrintRequestRevision2
    req.imageCropAndScaleOption = .scaleFill
    if let r = rect { req.regionOfInterest = r }
    try? VNImageRequestHandler(cgImage: image, options: [:]).perform([req])
    guard let obs = req.results?.first as? VNFeaturePrintObservation, obs.elementCount == dims else { return nil }
    return obs.data.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }
  }
  func name(_ image: CGImage, _ rect: CGRect?) -> (String, Float)? {
    guard var x = features(image, rect) else { return nil }
    let norm = sqrt(x.reduce(0) { $0 + $1 * $1 }) + 1e-8
    x = x.map { $0 / norm }
    if let h = hidden {
      var z = [Float](repeating: 0, count: inputs)
      for j in 0..<inputs { z[j] = h[dims * inputs + j] }
      for i in 0..<dims where x[i] != 0 { let xi = x[i]; let row = i * inputs; for j in 0..<inputs { z[j] += xi * h[row + j] } }
      x = z.map { max($0, 0) }
    }
    let k = labels.count
    var s = [Float](repeating: 0, count: k)
    for j in 0..<k { s[j] = w[inputs * k + j] }
    for i in 0..<inputs where x[i] != 0 { let xi = x[i]; let row = i * k; for j in 0..<k { s[j] += xi * w[row + j] } }
    let m = s.max() ?? 0
    let e = s.map { exp($0 - m) }
    let sum = e.reduce(0, +)
    guard let best = e.indices.max(by: { e[$0] < e[$1] }) else { return nil }
    return (labels[best], e[best] / sum)
  }
}

var args = Array(CommandLine.arguments.dropFirst())
var namer: Namer? = nil
if let i = args.firstIndex(of: "--namer"), i + 1 < args.count {
  namer = Namer(dir: args[i + 1])
  args.removeSubrange(i...(i + 1))
  FileHandle.standardError.write((namer == nil ? "namer missing\n" : "namer: \(namer!.labels.count) labels, encoder: \(namer!.encoder != nil)\n").data(using: .utf8)!)
}
if let i = args.firstIndex(of: "--eval"), i + 1 < args.count, let n = namer {
  let dir = args[i + 1]
  var right = 0, total = 0, sure = 0, sureRight = 0
  for label in ((try? FileManager.default.contentsOfDirectory(atPath: dir)) ?? []).sorted() where !label.hasPrefix(".") {
    for f in (try? FileManager.default.contentsOfDirectory(atPath: dir + "/" + label)) ?? [] where f.hasSuffix(".jpg") {
      guard let ci = CIImage(contentsOf: URL(fileURLWithPath: dir + "/" + label + "/" + f)),
            let cg = CIContext().createCGImage(ci, from: ci.extent), let got = n.name(cg, nil) else { continue }
      total += 1
      if got.0 == label { right += 1 }
      if got.1 >= 0.75 { sure += 1; if got.0 == label { sureRight += 1 } }
    }
  }
  let pct = { (a: Int, b: Int) in b == 0 ? 0 : Double(a) * 100 / Double(b) }
  print(String(format: "phone path on %d test pictures: top-1 %.1f%%; at 0.75 sure: %.1f%% named, %.1f%% right", total, pct(right, total), pct(sure, total), pct(sureRight, sure)))
  exit(0)
}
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
    if let n = namer, let got = n.name(cg, r), got.0 != "_other", got.1 >= 0.3 {
      let k = "fn:" + got.0
      best[k] = max(best[k] ?? 0, got.1); hits[k, default: 0] += 1
    }
  }
  let text = VNRecognizeTextRequest()
  text.recognitionLevel = .accurate
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([text])
  let lines = (text.results ?? []).compactMap { $0.topCandidates(1).first?.string }
  let labels = best.sorted { $0.value > $1.value }.prefix(80).map { ["label": $0.key, "conf": Double($0.value), "tiles": hits[$0.key] ?? 0] }
  results.append(["file": (path as NSString).lastPathComponent, "labels": labels, "text": lines])
}
let data = try! JSONSerialization.data(withJSONObject: results, options: [.prettyPrinted, .sortedKeys])
print(String(data: data, encoding: .utf8)!)
