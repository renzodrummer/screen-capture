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
                let imgBuffer = source.thumbnail.toPNG();

                try {
                    imgBuffer = await sharp(imgBuffer)
                        .blur(15)
                        .jpeg({ quality: 80 })
                        .toBuffer();

                    const fileName = `screenshot-screen${index + 1}-${timestamp}.jpg`;
                    const filePath = path.join(os.homedir(), fileName);

                    await fs.promises.writeFile(filePath, imgBuffer);
                    shell.openExternal(`file://${filePath}`);
                } catch (processingError) {
                    console.error(
                        `Failed to process/blur image for Screen ${index + 1}:`,
                        processingError,
                    );
                }
            }),
        );
    });

    ipcMain.handle("get-screen-count", () => {
        return screen.getAllDisplays().length;
    });
});
