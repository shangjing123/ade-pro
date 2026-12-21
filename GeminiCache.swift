import Foundation
import CryptoKit

// Only ADE's own local snapshot. No Gemini keys, credentials or application storage.
let input = FileHandle.standardInput.readDataToEndOfFile()
guard input.count > 32 else { exit(1) }
let key = SymmetricKey(data: input.prefix(32))
let data = Data(input.dropFirst(32))
do {
    let output: Data
    switch CommandLine.arguments.last {
    case "save":
        guard let sealed = try AES.GCM.seal(data, using: key).combined else { exit(1) }
        output = sealed
    case "load":
        output = try AES.GCM.open(AES.GCM.SealedBox(combined: data), using: key)
    default: exit(1)
    }
    FileHandle.standardOutput.write(output)
} catch { exit(2) }
