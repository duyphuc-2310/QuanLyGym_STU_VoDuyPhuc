@echo off
title DONG BO CODE LEN GITHUB - CITYGYM STU
cd /d "%~dp0"

echo [1/3] Kiem tra va them toan bo file thay doi...
git add -A

echo [2/3] Tao commit moi...
git commit -m "Phan quyen chuc nang hoi vien theo goi (co PT / khong PT), tai khoan rieng cho tung PT, quy trinh PT xac nhan lich -> hoan thanh tru 1 buoi, va ghi chu HLV dong bo sang hoi vien"

echo [3/3] Day code len GitHub...
git push origin main

echo.
echo ==============================================
echo DA DAY CODE LEN GITHUB THANH CONG!
echo Vercel se tu dong build lai website trong 15s.
echo ==============================================
pause
