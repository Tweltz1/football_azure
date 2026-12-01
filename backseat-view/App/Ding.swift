import AVFoundation

/// Short chimes made in code (no sound files), played on this phone.
final class Ding {
    enum Tune {
        /// The two-note ding (crying, fussing, test).
        case ding
        /// Soft, slow falling music-box notes: the baby fell asleep.
        case asleep
        /// Quick, bright rising notes: the baby woke up.
        case awake
    }

    private var player: AVAudioPlayer?
    private static let wav = make([(1318.5, 0.28), (987.8, 0.5)], decay: 6, loud: 0.6)
    /// G5 E5 D5 C5, gentle and slow, like the end of a lullaby.
    private static let asleepWav = make([(783.99, 0.45), (659.25, 0.45), (587.33, 0.45), (523.25, 1.1)], decay: 3, loud: 0.4)
    /// C5 E5 G5 C6, quick and bright.
    private static let awakeWav = make([(523.25, 0.13), (659.25, 0.13), (783.99, 0.13), (1046.5, 0.45)], decay: 7, loud: 0.55)

    private static func make(_ notes: [(Double, Double)], decay: Double, loud: Double) -> Data {
        let rate = 22_050
        var samples: [Int16] = []
        for (hz, seconds) in notes {
            let count = Int(Double(rate) * seconds)
            for i in 0..<count {
                let t = Double(i) / Double(rate)
                let fade = exp(-t * decay) * min(1, t * 200)
                let v = (sin(2 * .pi * hz * t) + 0.3 * sin(4 * .pi * hz * t)) * fade * loud
                samples.append(Int16(max(-1, min(1, v)) * 32_000))
            }
        }
        var data = Data()
        func put<T: FixedWidthInteger>(_ v: T) { var x = v.littleEndian; data.append(Data(bytes: &x, count: MemoryLayout<T>.size)) }
        let body = samples.count * 2
        data.append(contentsOf: Array("RIFF".utf8)); put(UInt32(36 + body))
        data.append(contentsOf: Array("WAVEfmt ".utf8)); put(UInt32(16)); put(UInt16(1)); put(UInt16(1))
        put(UInt32(rate)); put(UInt32(rate * 2)); put(UInt16(2)); put(UInt16(16))
        data.append(contentsOf: Array("data".utf8)); put(UInt32(body))
        samples.forEach { put($0) }
        return data
    }

    /// `times`: 1 for a gentle ding, 2 for a more urgent double ding.
    func play(_ tune: Tune = .ding, times: Int = 1, volume: Float = 1) {
        let wav = tune == .asleep ? Self.asleepWav : tune == .awake ? Self.awakeWav : Self.wav
        guard let player = try? AVAudioPlayer(data: wav) else { return }
        player.volume = volume
        player.numberOfLoops = max(0, times - 1)
        player.play()
        self.player = player
    }
}
