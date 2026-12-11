const express = require("express");
const path = require("path");
const fs = require("fs");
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

// 角色像素立繪與技能圖示路由（自動兼容所有副檔名與大小寫）
app.get("/char-img/:id", (req, res) => {
    const safeId = req.params.id.replace(/[^a-zA-Z0-9_-]/g, "");
    const searchDirs = [path.join(__dirname, "images"), __dirname];
    for (const dir of searchDirs) {
        if (!fs.existsSync(dir)) continue;
        const files = fs.readdirSync(dir);
        const match = files.find(f => path.parse(f).name.toLowerCase() === safeId.toLowerCase());
        if (match) return res.sendFile(path.join(dir, match));
    }
    res.status(404).end();
});

// 背景音樂與音效路由（自動兼容所有副檔名與大小寫，優先搜尋 audio/ 資料夾）
app.get("/audio/:id", (req, res) => {
    const safeId = req.params.id.replace(/[^a-zA-Z0-9_-]/g, "");
    const validExts = [".mp3", ".wav", ".ogg", ".m4a", ".aac", ".webm"];
    const searchDirs = [path.join(__dirname, "audio"), __dirname];
    for (const dir of searchDirs) {
        if (!fs.existsSync(dir)) continue;
        const files = fs.readdirSync(dir);
        const match = files.find(f => {
            const parsed = path.parse(f);
            return parsed.name.toLowerCase() === safeId.toLowerCase() && validExts.includes(parsed.ext.toLowerCase());
        });
        if (match) return res.sendFile(path.join(dir, match));
    }
    res.status(404).end();
});

// 監聽雲端動態分配的 PORT 與 0.0.0.0
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tactical Chess Server running on port ${PORT}`);
});