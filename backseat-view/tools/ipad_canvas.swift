// Puts an iPhone App Store screenshot on a 13-inch iPad canvas (2048 x 2732, Stork View teal), for when
// App Store Connect asks for an iPad set even though the app is iPhone only.
// Usage: swift tools/ipad_canvas.swift in.png out.png
import AppKit

let args = CommandLine.arguments
guard let shot = NSImage(contentsOfFile: args[1]) else { fatalError("can't read \(args[1])") }
let size = NSSize(width: 2048, height: 2732)
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width), pixelsHigh: Int(size.height), bitsPerSample: 8,
                           samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor(red: 0x0F / 255, green: 0x5C / 255, blue: 0x55 / 255, alpha: 1).setFill()
NSRect(origin: .zero, size: size).fill()
let h: CGFloat = 2500, w = h * shot.size.width / shot.size.height
let frame = NSRect(x: (size.width - w) / 2, y: (size.height - h) / 2, width: w, height: h)
NSBezierPath(roundedRect: frame, xRadius: 90, yRadius: 90).addClip()
shot.draw(in: frame)
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2]))
