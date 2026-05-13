const captureBtn = document.getElementById("camera-btn");
const screenInfo = document.getElementById("screen-info");
let isTracking = false;

async function updateScreenCount() {
    if (window.electronAPI) {
        try {
            const count = await window.electronAPI.getScreenCount();
            if (screenInfo) {
                screenInfo.innerText = `You have ${count} screen(s) connected.`;
            }
        } catch (error) {
            if (screenInfo) {
                screenInfo.innerText = "Error fetching screen count.";
            }
            console.error(error);
        }
    } else {
        if (screenInfo) {
            screenInfo.innerText = "Error: Electron API not found.";
        }
    }
}

if (captureBtn) {
    captureBtn.addEventListener("click", () => {
        if (window.electronAPI) {
            if (!isTracking) {
                const intervalMinutes = 15;
                window.electronAPI.startAutoCapture(intervalMinutes);
                isTracking = true;
                captureBtn.innerText = "Stop Tracking";
            } else {
                window.electronAPI.stopAutoCapture();
                isTracking = false;
                captureBtn.innerText = "Start Tracking";
            }
        }
    });
}

updateScreenCount();
