const express = require("express");
const path = require("path");
const app = express();

app.use(express.json());
app.use(express.static(__dirname));

// 雲端對戰房間記憶體儲存（超過 2 小時未活動自動清理，節省主機記憶體）
const rooms = {};
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

setInterval(() => {
    const now = Date.now();
    for (const id of Object.keys(rooms)) {
        if (now - (rooms[id]._updatedAt || 0) > ROOM_TTL_MS) {
            delete rooms[id];
        }
    }
}, 15 * 60 * 1000);

// 首頁預設回傳 index.html
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// 取得房間狀態
app.get("/api/room/:roomId", (req, res) => {
    const room = rooms[req.params.roomId] || null;
    res.json(room);
});

// 更新房間狀態
app.post("/api/room/:roomId", (req, res) => {
    const payload = req.body;
    if (payload && typeof payload === "object") {
        payload._updatedAt = Date.now();
        rooms[req.params.roomId] = payload;
    }
    res.json({ ok: true });
});

// 角色像素立繪路由（優先讀取 images/ 子資料夾，若無則找根目錄）
app.get("/char-img/:id", (req, res) => {
    const fileMap = {
        lava_giant: "lava_giant.jpg",
        sniper: "sniper.jpg",
        skill_lava_burst: "skill_lava_burst.jpeg"
    };
    const fileName = fileMap[req.params.id];
    if (!fileName) return res.status(404).end();

    const imagesPath = path.join(__dirname, "images", fileName);
    const rootPath = path.join(__dirname, fileName);
    res.sendFile(imagesPath, (err) => {
        if (err) {
            res.sendFile(rootPath, (err2) => {
                if (err2) res.status(404).end();
            });
        }
    });
});

// 監聽雲端動態分配的 PORT 與 0.0.0.0
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tactical Chess Server running on port ${PORT}`);
});
