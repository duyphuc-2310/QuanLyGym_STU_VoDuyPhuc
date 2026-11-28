@echo off
title DONG BO CODE LEN GITHUB - CITYGYM STU
cd /d "%~dp0"

echo [1/3] Kiem tra va them toan bo file thay doi...
git add -A

echo [2/3] Tao commit moi...
git commit -m "Sua loi quet QR khac thiet bi (dong bo du lieu khach hang qua ma QR CG|T, CG|P, CG|H giua may khach va dien thoai le tan)"

echo [3/3] Day code len GitHub...
git push origin main

echo.
echo ==============================================
echo DA DAY CODE LEN GITHUB THANH CONG!
echo Vercel se tu dong build lai website trong 15s.
echo ==============================================
pause
