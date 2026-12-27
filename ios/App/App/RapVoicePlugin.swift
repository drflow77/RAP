import AVFoundation
import Capacitor
import Foundation

// Lectura en voz del devocional con la voz del iPhone (equivalente de
// RapVoicePlugin.java en Android). El audio se declara como «reproducción»,
// igual que una app de música o podcasts: suena aunque el teléfono esté en
// modo Silencio, sale por Bluetooth y CarPlay y sigue con la pantalla
// bloqueada (UIBackgroundModes: audio en Info.plist).
@objc(RapVoicePlugin)
public class RapVoicePlugin: CAPPlugin, CAPBridgedPlugin, AVSpeechSynthesizerDelegate {
    public let identifier = "RapVoicePlugin"
    public let jsName = "RapVoice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]

    private static let regionScore: [String: Int] = ["es-MX": 5, "es-US": 4, "es-419": 3, "es-ES": 1]

    // Lectura en curso: se resuelve al terminar la última frase o al detenerse.
    // Cada lectura usa su propio sintetizador, así los avisos de una lectura
    // ya detenida no se confunden con los de la nueva.
    private var synthesizer: AVSpeechSynthesizer?
    private var current: CAPPluginCall?
    // Las frases se entregan una por una, al terminar la anterior: en iOS 27 la
    // cola de AVSpeechSynthesizer puede leerlas en desorden si se mandan juntas.
    private var utterances: [AVSpeechUtterance] = []
    private var position = 0
    private var releaseSession: DispatchWorkItem?

    override public func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleInterruption(_:)),
            name: AVAudioSession.interruptionNotification,
            object: AVAudioSession.sharedInstance()
        )
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    @objc func speak(_ call: CAPPluginCall) {
        call.keepAlive = true
        DispatchQueue.main.async {
            let texts = call.getArray("texts", String.self) ?? []
            if texts.isEmpty {
                self.settle(call, completed: true)
                return
            }

            self.finish(completed: false)
            self.releaseSession?.cancel()
            self.releaseSession = nil

            let session = AVAudioSession.sharedInstance()
            do {
                try session.setCategory(.playback, mode: .spokenAudio, options: [])
                try session.setActive(true)
            } catch {
                call.reject("No se pudo usar el audio del teléfono", nil, error)
                self.bridge?.releaseCall(call)
                return
            }

            let synth = AVSpeechSynthesizer()
            synth.delegate = self
            self.synthesizer = synth
            self.current = call

            let voice = Self.bestSpanishVoice()
            let rate = AVSpeechUtteranceDefaultSpeechRate * (call.getFloat("rate") ?? 1.0)
            let pitch = call.getFloat("pitch") ?? 1.0
            self.utterances = texts.map { text in
                let utterance = AVSpeechUtterance(string: text)
                utterance.voice = voice
                utterance.rate = min(max(rate, AVSpeechUtteranceMinimumSpeechRate), AVSpeechUtteranceMaximumSpeechRate)
                utterance.pitchMultiplier = min(max(pitch, 0.5), 2.0)
                return utterance
            }
            self.position = 0
            synth.speak(self.utterances[0])
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.finish(completed: false)
            call.resolve()
        }
    }

    // La voz en español más natural que tenga instalada el iPhone: primero
    // Premium, luego Mejorada, y entre iguales la de México. Las voces de
    // broma y las robóticas «Eloquence» (Eddy, Flo, Rocko…) se descartan.
    private static func bestSpanishVoice() -> AVSpeechSynthesisVoice? {
        func score(_ voice: AVSpeechSynthesisVoice) -> Int {
            var total = regionScore[voice.language] ?? 0
            switch voice.quality {
            case .premium: total += 30
            case .enhanced: total += 20
            default: break
            }
            return total
        }

        let voices = AVSpeechSynthesisVoice.speechVoices().filter { voice in
            guard voice.language.lowercased().hasPrefix("es") else { return false }
            let id = voice.identifier.lowercased()
            if id.contains("eloquence") || id.contains("speech.synthesis.voice") { return false }
            if #available(iOS 17.0, *) {
                if voice.voiceTraits.contains(.isNoveltyVoice) || voice.voiceTraits.contains(.isPersonalVoice) {
                    return false
                }
            }
            return true
        }
        return voices.max { score($0) < score($1) }
            ?? AVSpeechSynthesisVoice(language: "es-MX")
            ?? AVSpeechSynthesisVoice(language: "es-ES")
    }

    // Termina la lectura en curso (si la hay) y resuelve la llamada de JS para
    // que el botón vuelva a su estado. `completed` dice si llegó al final o se
    // interrumpió (pausa, llamada, otra lectura).
    private func finish(completed: Bool) {
        let call = current
        let synth = synthesizer
        current = nil
        synthesizer = nil
        utterances.removeAll()
        position = 0

        if let synth = synth {
            synth.delegate = nil
            if !completed { synth.stopSpeaking(at: .immediate) }
            scheduleSessionRelease()
        }
        if let call = call { settle(call, completed: completed) }
    }

    private func settle(_ call: CAPPluginCall, completed: Bool) {
        call.resolve(["completed": completed])
        bridge?.releaseCall(call)
    }

    // Suelta el audio un momento después de callar, para que la música que se
    // pausó vuelva a sonar. La espera evita soltarlo y pedirlo de nuevo cuando
    // una lectura reemplaza a otra o se reanuda enseguida.
    private func scheduleSessionRelease() {
        releaseSession?.cancel()
        let work = DispatchWorkItem { [weak self] in
            guard let self = self, self.synthesizer == nil else { return }
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
        releaseSession = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8, execute: work)
    }

    // Entró una llamada u otra app tomó el audio: queda en pausa para continuar
    @objc private func handleInterruption(_ notification: Notification) {
        guard let raw = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              AVAudioSession.InterruptionType(rawValue: raw) == .began else { return }
        DispatchQueue.main.async { self.finish(completed: false) }
    }

    // MARK: - AVSpeechSynthesizerDelegate

    // Avisa a JS qué frase va leyendo, para poder continuar ahí tras una pausa
    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didStart utterance: AVSpeechUtterance) {
        DispatchQueue.main.async {
            guard synthesizer === self.synthesizer,
                  self.isCurrent(utterance) else { return }
            self.notifyListeners("progress", data: ["index": self.position])
        }
    }

    // Y por qué letra de la frase va, para continuar en la misma palabra
    public func speechSynthesizer(
        _ synthesizer: AVSpeechSynthesizer,
        willSpeakRangeOfSpeechString characterRange: NSRange,
        utterance: AVSpeechUtterance
    ) {
        DispatchQueue.main.async {
            guard synthesizer === self.synthesizer, self.isCurrent(utterance) else { return }
            self.notifyListeners("progress", data: ["index": self.position, "at": characterRange.location])
        }
    }

    public func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        DispatchQueue.main.async {
            guard synthesizer === self.synthesizer, self.isCurrent(utterance) else { return }
            self.position += 1
            if self.position < self.utterances.count {
                synthesizer.speak(self.utterances[self.position])
            } else {
                self.finish(completed: true)
            }
        }
    }

    private func isCurrent(_ utterance: AVSpeechUtterance) -> Bool {
        position < utterances.count && utterances[position] === utterance
    }
}
