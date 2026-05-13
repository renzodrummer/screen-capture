const {
    app,
    BrowserWindow,
    ipcMain,
    screen,
    desktopCapturer,
    shell,
    Tray,
    Menu,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const sharp = require("sharp");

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

    ipcMain.on("capture-screen", async (event) => {
        try {
            const cursorPoint = screen.getCursorScreenPoint();

            const activeDisplay = screen.getDisplayNearestPoint(cursorPoint);

            const screens = await desktopCapturer.getSources({
                types: ["screen"],
                thumbnailSize: {
                    width: activeDisplay.size.width,
                    height: activeDisplay.size.height,
                },
                fetchWindowIcons: false,
            });

            let activeSource = screens.find(
                (source) => source.display_id === activeDisplay.id.toString(),
            );

            if (!activeSource) {
                activeSource = screens[0];
            }

            let imgBuffer = activeSource.thumbnail.toPNG();
            const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

            imgBuffer = await sharp(imgBuffer)
                .blur(15)
                .jpeg({ quality: 80 })
                .toBuffer();

            const fileName = `screenshot-active-${timestamp}.jpg`;
            const filePath = path.join(os.homedir(), fileName);

            await fs.promises.writeFile(filePath, imgBuffer);
            shell.openExternal(`file://${filePath}`);
        } catch (error) {
            console.error("Failed to process/blur the active screen:", error);
        }
    });

    ipcMain.handle("get-screen-count", () => {
        return screen.getAllDisplays().length;
    });
});
