import ExpoModulesCore
import CoreML
import UIKit
import Vision

final class PhotoOpenException: Exception {
  override var reason: String { "Could not open that photo." }
}

// Apple Vision text recognition: runs on the phone, free, works offline, needs no API key.
public class RecipeReaderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("RecipeReader")

    // Text lines in the photo at `uri` (a file:// URI). Boxes are 0...1 with the origin at the top left.
    AsyncFunction("recognizeText") { (uri: String) throws -> [[String: Any]] in
      let path = URL(string: uri)?.path ?? uri
      guard let image = UIImage(contentsOfFile: path), let cgImage = image.cgImage else {
        throw PhotoOpenException()
      }
      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = true
      request.recognitionLanguages = ["en-US"]

      let handler = VNImageRequestHandler(cgImage: cgImage, orientation: Self.orientation(image.imageOrientation))
      try handler.perform([request])

      return (request.results ?? []).compactMap { observation in
        guard let best = observation.topCandidates(1).first else { return nil }
        let box = observation.boundingBox
        return [
          "text": best.string,
          "x": Double(box.minX),
          "y": Double(1 - box.maxY),
          "width": Double(box.width),
          "height": Double(box.height),
        ]
      }
    }

    // [{label, conf, tiles}] (best confidence over the whole photo and its tiles) and the text lines.
    AsyncFunction("findFood") { (uri: String) throws -> [String: Any] in
      let path = URL(string: uri)?.path ?? uri
      guard let image = UIImage(contentsOfFile: path), let cgImage = image.cgImage else {
        throw PhotoOpenException()
      }
      let orientation = Self.orientation(image.imageOrientation)
      var best: [String: Float] = [:]
      var hits: [String: Int] = [:]
      // Plus each separate object Apple finds on the shelves (a pepper, a carton), a little wider than its outline.
      var rects = Self.tileRects()
      let objects = VNGenerateObjectnessBasedSaliencyImageRequest()
      try? VNImageRequestHandler(cgImage: cgImage, orientation: orientation).perform([objects])
      for o in ((objects.results?.first as? VNSaliencyImageObservation)?.salientObjects ?? []).prefix(12) {
        let b = o.boundingBox.insetBy(dx: -o.boundingBox.width * 0.15, dy: -o.boundingBox.height * 0.15)
          .intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
        if b.width > 0.05 && b.height > 0.05 { rects.append(b) }
      }
      for rect in rects {
        let request = VNClassifyImageRequest()
        if let r = rect { request.regionOfInterest = r }
        try? VNImageRequestHandler(cgImage: cgImage, orientation: orientation).perform([request])
        for o in request.results ?? [] where o.confidence >= 0.1 {
          best[o.identifier] = max(best[o.identifier] ?? 0, o.confidence)
          hits[o.identifier, default: 0] += 1
        }
      }
      // Our own food namer on the same looks: "fn:<ingredient>" (skips "_other", the not-food class).
      if let namer = Self.namer {
        for rect in rects {
          guard let got = namer.name(cgImage, orientation, rect), got.0 != "_other", got.1 >= 0.3 else { continue }
          let key = "fn:" + got.0
          best[key] = max(best[key] ?? 0, got.1)
          hits[key, default: 0] += 1
        }
      }
      let text = VNRecognizeTextRequest()
      text.recognitionLevel = .accurate
      text.usesLanguageCorrection = true
      try? VNImageRequestHandler(cgImage: cgImage, orientation: orientation).perform([text])
      let lines = (text.results ?? []).compactMap { $0.topCandidates(1).first?.string }
      let labels: [[String: Any]] = best.sorted { $0.value > $1.value }.prefix(80).map {
        ["label": $0.key, "conf": Double($0.value), "tiles": hits[$0.key] ?? 0]
      }
      return ["labels": labels, "text": lines]
    }
  }

  // Fridge / pantry photo for "What can I make?": Apple's built-in image labels on the whole photo and on
  // overlapping tiles (so a carton in one corner still gets its own look), plus any text on labels.
  // Everything runs on the phone; nothing is uploaded.
  private static let namer: FoodNamer? = FoodNamer()

  private static func tileRects() -> [CGRect?] {
    var t: [CGRect?] = [nil]
    for n in [2, 3, 4] {
      let size = min(1.0, 1.0 / Double(n) * 1.3)
      for i in 0..<n {
        for j in 0..<n {
          let x = min(max(0, Double(i) / Double(n) - 0.15 / Double(n)), 1 - size)
          let y = min(max(0, Double(j) / Double(n) - 0.15 / Double(n)), 1 - size)
          t.append(CGRect(x: x, y: y, width: size, height: size))
        }
      }
    }
    return t
  }

  private static func orientation(_ o: UIImage.Orientation) -> CGImagePropertyOrientation {
    switch o {
    case .up: return .up
    case .down: return .down
    case .left: return .left
    case .right: return .right
    case .upMirrored: return .upMirrored
    case .downMirrored: return .downMirrored
    case .leftMirrored: return .leftMirrored
    case .rightMirrored: return .rightMirrored
    @unknown default: return .up
    }
  }
}

// Shop Stride's own food namer: a small softmax on top of Apple's image feature print, trained by
// tools/food-namer on thousands of free labeled food photos (LVIS + Open Images). Runs on the phone.
final class FoodNamer {
  let labels: [String]
  let w: [Float]  // (inputs + 1) x kinds, last row is the bias
  let inputs: Int
  let hidden: [Float]?  // optional small net in front: (dims + 1) x inputs, ReLU
  let dims: Int
  init?() {
    let bundles = [Bundle.main, Bundle(for: FoodNamer.self)]
    func file(_ name: String, _ ext: String) -> Data? {
      bundles.lazy.compactMap { $0.url(forResource: name, withExtension: ext) }.first.flatMap { try? Data(contentsOf: $0) }
    }
    func floats(_ d: Data) -> [Float] { d.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) } }
    guard let ld = file("labels", "json"), let blob = file("namer", "f32"),
          let l = try? JSONSerialization.jsonObject(with: ld) as? [[String: Any]] else { return nil }
    labels = l.compactMap { $0["label"] as? String }
    w = floats(blob)
    guard !labels.isEmpty, w.count % labels.count == 0 else { return nil }
    inputs = w.count / labels.count - 1
    hidden = file("hidden", "f32").map(floats)
    if let h = hidden {
      guard inputs > 0, h.count % inputs == 0 else { return nil }
      dims = h.count / inputs - 1
    } else {
      dims = inputs
    }
    // TinyCLIP image encoder (MIT license), added by the app build from the newest stride-food-namer release.
    // Without it the namer runs on Apple's feature print (the weights bundled in the repo).
    let config = MLModelConfiguration()
    config.computeUnits = .all
    encoder = bundles.lazy.compactMap { $0.url(forResource: "FoodEncoder", withExtension: "mlmodelc") }.first
      .flatMap { try? VNCoreMLModel(for: MLModel(contentsOf: $0, configuration: config)) }
  }
  let encoder: VNCoreMLModel?

  private func features(_ image: CGImage, _ orientation: CGImagePropertyOrientation, _ rect: CGRect?) -> [Float]? {
    if let encoder {
      let req = VNCoreMLRequest(model: encoder)
      req.imageCropAndScaleOption = .scaleFill
      if let r = rect { req.regionOfInterest = r }
      try? VNImageRequestHandler(cgImage: image, orientation: orientation).perform([req])
      guard let a = (req.results?.first as? VNCoreMLFeatureValueObservation)?.featureValue.multiArrayValue, a.count == dims else { return nil }
      return (0..<dims).map { a[$0].floatValue }
    }
    // The bundled weights were trained on revision 2 feature prints (iOS 17+); older phones just skip it.
    guard #available(iOS 17.0, *) else { return nil }
    let req = VNGenerateImageFeaturePrintRequest()
    req.revision = VNGenerateImageFeaturePrintRequestRevision2
    req.imageCropAndScaleOption = .scaleFill
    if let r = rect { req.regionOfInterest = r }
    try? VNImageRequestHandler(cgImage: image, orientation: orientation).perform([req])
    guard let obs = req.results?.first as? VNFeaturePrintObservation, obs.elementCount == dims else { return nil }
    return obs.data.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }
  }

  func name(_ image: CGImage, _ orientation: CGImagePropertyOrientation, _ rect: CGRect?) -> (String, Float)? {
    guard var x = features(image, orientation, rect) else { return nil }
    let norm = sqrt(x.reduce(0) { $0 + $1 * $1 }) + 1e-8
    x = x.map { $0 / norm }
    if let h = hidden {
      var z = [Float](repeating: 0, count: inputs)
      for j in 0..<inputs { z[j] = h[dims * inputs + j] }
      for i in 0..<dims where x[i] != 0 {
        let xi = x[i]
        let row = i * inputs
        for j in 0..<inputs { z[j] += xi * h[row + j] }
      }
      x = z.map { max($0, 0) }
    }
    let k = labels.count
    var s = [Float](repeating: 0, count: k)
    for j in 0..<k { s[j] = w[inputs * k + j] }
    for i in 0..<inputs where x[i] != 0 {
      let xi = x[i]
      let row = i * k
      for j in 0..<k { s[j] += xi * w[row + j] }
    }
    let m = s.max() ?? 0
    let e = s.map { exp($0 - m) }
    let sum = e.reduce(0, +)
    guard let best = e.indices.max(by: { e[$0] < e[$1] }) else { return nil }
    return (labels[best], e[best] / sum)
  }
}
