// preload.js
const { contextBridge, ipcRenderer } = require("electron");

// We expose a global object called 'electronAPI' to the browser window
contextBridge.exposeInMainWorld("electronAPI", {
    // We only expose a function to send the specific 'capture-screen' message
    captureScreen: (blurRegions) =>
        ipcRenderer.send("capture-screen", blurRegions),

    // We can also expose the handler for getting the screen count
    getScreenCount: () => ipcRenderer.invoke("get-screen-count"),
});
