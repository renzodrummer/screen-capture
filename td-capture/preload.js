const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    captureScreen: () => ipcRenderer.send("capture-screen"),
    startAutoCapture: (intervalMinutes) =>
        ipcRenderer.send("start-auto-capture", intervalMinutes),
    stopAutoCapture: () => ipcRenderer.send("stop-auto-capture"),
    getScreenCount: () => ipcRenderer.invoke("get-screen-count"),
});
