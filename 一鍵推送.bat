@echo off
chcp 65001 > nul
git add .
git commit -m "update"
git push
echo.
echo ✅ 推送完成！Render 正在自動更新中...
pause