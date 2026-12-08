import Capacitor
import UIKit

// Pantalla principal: la web de RAP dentro de Capacitor. Aquí se registran los
// plugins propios de la app (el equivalente de MainActivity.java en Android).
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(RapVoicePlugin())
    }
}
