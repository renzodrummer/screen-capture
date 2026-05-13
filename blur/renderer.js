const captureBtn = document.getElementById("camera-btn");
const screenInfo = document.getElementById("screen-info");

async function updateScreenCount() {
    if (window.electronAPI) {
        try {
            const count = await window.electronAPI.getScreenCount();
            screenInfo.innerText = `You have ${count} screen(s) connected.`;
        } catch (error) {
            screenInfo.innerText = "Error fetching screen count.";
            console.error(error);
        }
    } else {
        screenInfo.innerText = "Error: Electron API not found.";
    }
}

// updateScreenCount();

captureBtn.addEventListener("click", () => {
    // Define the coordinates you want to blur
    const sensitiveAreas = [
        { x: 50, y: 50, width: 200, height: 100 },
        { x: 500, y: 300, width: 400, height: 50 },
    ];

    if (window.electronAPI) {
        console.log("Requesting secure capture...");
        window.electronAPI.captureScreen(sensitiveAreas);
    } else {
        console.error(
            "Electron API is not available. Check your preload.js setup.",
        );
    }
});
