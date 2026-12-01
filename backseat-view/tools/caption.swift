// Draws an App Store preview caption band: white bold text centred on Stork View teal, 886 x 250 PNG.
// Usage: swift tools/caption.swift "Caption text" out.png
import AppKit

let args = CommandLine.arguments
let text = args[1], out = args[2]
let size = NSSize(width: 886, height: 250)
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width), pixelsHigh: Int(size.height), bitsPerSample: 8,
                           samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor(red: 0x0F / 255, green: 0x5C / 255, blue: 0x55 / 255, alpha: 1).setFill()
NSRect(origin: .zero, size: size).fill()
let style = NSMutableParagraphStyle()
style.alignment = .center
let attrs: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: 52, weight: .bold), .foregroundColor: NSColor.white, .paragraphStyle: style]
let box = (text as NSString).boundingRect(with: NSSize(width: size.width - 60, height: size.height), options: [.usesLineFragmentOrigin], attributes: attrs)
(text as NSString).draw(with: NSRect(x: 30, y: (size.height - box.height) / 2 + 10, width: size.width - 60, height: box.height),
                        options: [.usesLineFragmentOrigin], attributes: attrs)
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
