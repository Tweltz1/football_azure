import ExpoModulesCore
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
