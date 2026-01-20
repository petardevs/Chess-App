const { app, BrowserWindow } = require("electron");
const path = require("path");

// live reload (samo u dev-u, ali ovde namerno uvek)
require("electron-reload")(path.join(__dirname, "..", ".."), {
   electron: path.join(__dirname, "..", "..", "node_modules", ".bin", "electron")
});

function createWindow() {
   const win = new BrowserWindow({
      width: 500,
      height: 550,
      frame: true,          // ⬅ nema OS okvira
      transparent: false, 
      icon: path.join(__dirname, "..", "img", "icon.png"),
      webPreferences: {
         nodeIntegration: true,
         contextIsolation: false
      },
   });

   win.loadFile(path.join(__dirname, "..", "..", "index.html"));
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
   if (process.platform !== "darwin") app.quit();
});
