const {
    app,
    BrowserWindow,
    ipcMain,
    screen,
    desktopCapturer,
    shell,
    Tray,
    Menu,
    Notification,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const sharp = require("sharp");

let autoCaptureInterval = null;
let autoCaptureTimeout = null;

async function executeSecureCapture() {
    try {
        const displays = screen.getAllDisplays();
        const maxWidth = Math.max(...displays.map((d) => d.size.width));
        const maxHeight = Math.max(...displays.map((d) => d.size.height));

        const screens = await desktopCapturer.getSources({
            types: ["screen"],
            thumbnailSize: {
                width: maxWidth,
                height: maxHeight,
            },
            fetchWindowIcons: false,
        });

        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

        await Promise.all(
            screens.map(async (source, index) => {
                try {
                    let imgBuffer = source.thumbnail.toPNG();

                    imgBuffer = await sharp(imgBuffer)
                        .blur(15)
                        .jpeg({ quality: 80 })
                        .toBuffer();

                    const fileName = `screenshot-screen${index + 1}-${timestamp}.jpg`;
                    const filePath = path.join(os.homedir(), fileName);

                    await fs.promises.writeFile(filePath, imgBuffer);
                } catch (processingError) {
                    console.error(processingError);
                }
            }),
        );

        if (Notification.isSupported()) {
            new Notification({
                title: "Screens Captured",
                body: "Secure screenshots of all monitors were recorded.",
                icon: path.join(__dirname, "assets/camera.ico"),
            }).show();
        }
    } catch (error) {
        console.error(error);
    }
}

app.whenReady().then(() => {
    const window = new BrowserWindow({
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, "preload.js"),
        },
        frame: false,
        transparent: true,
        show: false,
    });

    const iconPath = path.join(__dirname, "assets/camera.ico");
    const tray = new Tray(iconPath);
    tray.on("click", () => {
        if (window.isVisible()) {
            window.hide();
        } else {
            window.show();
        }
    });

    const menuTemplate = [
        {
            label: "Quit",
            click: () => {
                app.quit();
            },
        },
    ];

    const contextMenu = Menu.buildFromTemplate(menuTemplate);
    tray.setContextMenu(contextMenu);

    window.loadFile("index.html");

    ipcMain.on("capture-screen", async () => {
        await executeSecureCapture();
    });

    ipcMain.on("start-auto-capture", (event, intervalMinutes) => {
        const intervalMs = intervalMinutes * 60 * 1000;

        executeSecureCapture();

        autoCaptureInterval = setInterval(() => {
            const randomDelayMs = Math.floor(Math.random() * intervalMs);

            autoCaptureTimeout = setTimeout(() => {
                executeSecureCapture();
            }, randomDelayMs);
        }, intervalMs);
    });

    ipcMain.on("stop-auto-capture", () => {
        if (autoCaptureInterval) {
            clearInterval(autoCaptureInterval);
            autoCaptureInterval = null;
        }
        if (autoCaptureTimeout) {
            clearTimeout(autoCaptureTimeout);
            autoCaptureTimeout = null;
        }
    });

    ipcMain.handle("get-screen-count", () => {
        return screen.getAllDisplays().length;
    });
});
