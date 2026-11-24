//
//  ViewController.swift
//  MuseStatsMac
//
//  Created by Gair Shields on 2023-01-03.
//

import Cocoa

class ViewController: NSViewController, IXNLogListener {
    var museManager: IXNMuseManager?
    var museListener: IXNMuseListener?
    var dataListener: IXNMuseDataListener?
    var connectionListener: IXNMuseConnectionListener?
    var logManager: IXNLogManager?
    var museList = [String: IXNMuse]()

    @IBOutlet weak var graphView: EEGGraphView!
    @IBOutlet weak var textView: NSTextView!
    @IBOutlet weak var buttonDisconnect: NSButton!
    @IBOutlet weak var buttonConnect: NSButton!
    @IBOutlet weak var buttonScan: NSButton!
    @IBOutlet weak var comboMuses: NSComboBox!
    
    override func viewDidLoad() {
        super.viewDidLoad()
        self.comboMuses.removeAllItems()
        self.logManager = IXNLogManager.instance()
        self.logManager?.setLogListener(self)
        self.museManager = IXNMuseManagerMac()
        self.museListener = MuseListener(parent: self)
        self.dataListener = DataListener(parent: self)
        self.connectionListener = ConnectionListener(parent: self)
        self.museManager?.removeFromList(after: 10)
        self.museManager?.setMuseListener(self.museListener)
        self.museManager?.startListening()
        self.textView.isEditable = false
        self.graphView.start()
    }
    
    func museListChanged() {
        DispatchQueue.main.async {
            self.museList.removeAll()
            self.comboMuses.removeAllItems()
            self.comboMuses.deselectItem(at: 0)
            if let muses = self.museManager?.getMuses() {
                for muse in muses {
                    self.museList[muse.getName()] = muse
                    self.comboMuses.addItem(withObjectValue: muse.getName())
                    self.log(message: "Found \(muse.getName()) with ID: \(muse.getMacAddress())")
                }
                if self.comboMuses.numberOfItems > 0 && self.comboMuses.indexOfSelectedItem == -1 {
                    self.comboMuses.selectItem(at: 0)
                }
            }
        }
    }
    
    func getSelectedItem(combo: NSComboBox) -> String? {
        if combo.indexOfSelectedItem != -1 {
            return combo.itemObjectValue(at: combo.indexOfSelectedItem) as? String
        }
        return nil
    }
    
    @IBAction func onScanClick(_ sender: Any) {
        self.museManager?.stopListening()
        self.museManager?.startListening()
    }
    
    @IBAction func onConnectClick(_ sender: Any) {
        if let m = getSelectedItem(combo: comboMuses) {
            if let muse = self.museList[m] {
                if muse.getConnectionState() == .disconnected {
                    self.museManager?.stopListening()
                    muse.unregisterAllListeners()
                    muse.register(self.connectionListener)
                    muse.register(self.dataListener, type: .eeg)
                    muse.setPreset(IXNMusePreset.preset21) // See documentation on presets
                    // you can use the internal async loop or define your own
                    // self.runAsynchronously(muse: muse)
                    muse.runAsynchronously()
                }
            }
        }
    }
    
    @IBAction func onDisconnectClick(_ sender: Any) {
        if let muses = self.museManager?.getMuses() {
            for muse in muses {
                if muse.getConnectionState() == .connected {
                    muse.disconnect()
                }
            }
        }
    }
    
    func runAsynchronously(muse: IXNMuse) {
        let TickIntervalSecs = 0.02
        muse.connect()
        Timer.scheduledTimer(withTimeInterval: TickIntervalSecs, repeats: true) { [weak self] timer in
            muse.execute()
            if muse.getConnectionState() == .disconnected {
                self?.log(message: "Detected disconnected state... stopping async execution")
                timer.invalidate()
            }
        }
    }
    
    func receive(_ packet: IXNMuseConnectionPacket, muse: IXNMuse?) {
        if packet.previousConnectionState == .connecting && packet.currentConnectionState == .disconnected {
            muse?.unregisterAllListeners()
            self.log(message: "\(muse?.getName() ?? "") disconnected")
            self.museManager?.startListening()
        }
        if packet.previousConnectionState == .connecting && packet.currentConnectionState == .connected {
            self.log(message: "\(muse?.getName() ?? "") connected")
        }
    }
    
    func receive(_ packet: IXNMuseDataPacket?, muse: IXNMuse?) {
        if packet != nil && packet!.packetType() == .eeg {
            self.graphView.addPoint(packet: packet!)
        }
    }
    
    func receiveLog(_ log: IXNLogPacket) {
        DispatchQueue.main.async {
            let attr: [NSAttributedString.Key: Any] = [
                .foregroundColor: self.textView.textColor!,
            ]
            self.textView.textStorage?.insert(NSAttributedString(string: "\(log.message)\n", attributes: attr), at: 0)
        }
    }
    
    func log(message: String) {
        self.logManager?.writeLog(IXNSeverity.sevDebug, raw: false, tag: "", message: message)
    }
    
    deinit {
        self.graphView?.stop()
        self.museManager?.stopListening()
        if let muses = self.museManager?.getMuses() {
            for muse in muses {
                muse.unregisterAllListeners()
                if muse.getConnectionState() == .connected {
                    muse.disconnect()
                }
            }
        }
    }
}

class MuseListener: IXNMuseListener {
    var parent: ViewController
    
    init(parent: ViewController){
        self.parent = parent
    }
    
    func museListChanged() {
        self.parent.museListChanged()
    }
}

class ConnectionListener: IXNMuseConnectionListener {
    var parent: ViewController
    
    init(parent: ViewController){
        self.parent = parent
    }
    
    func receive(_ packet: IXNMuseConnectionPacket, muse: IXNMuse?) {
        self.parent.receive(packet, muse: muse)
    }
}

class DataListener: IXNMuseDataListener {
    var parent: ViewController
    
    init(parent: ViewController){
        self.parent = parent
    }
    
    func receive(_ packet: IXNMuseDataPacket?, muse: IXNMuse?) {
        self.parent.receive(packet, muse: muse)
    }
    
    func receive(_ packet: IXNMuseArtifactPacket, muse: IXNMuse?) {
    }
}
