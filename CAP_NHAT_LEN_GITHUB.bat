@echo off
title DONG BO CODE LEN GITHUB - CITYGYM STU
cd /d "%~dp0"

echo [1/3] Kiem tra va them toan bo file thay doi...
git add -A
if errorlevel 1 (
  echo [LOI] Khong the chay git add!
  pause
  exit /b 1
)

echo [2/3] Tao commit moi...
git commit -m "Thiet ke lai toan bo Landing Page chuan Athletic-Luxury (Barry's style) gon dep, chuyen nghiep"

echo [3/3] Day code len GitHub...
git push origin main
if errorlevel 1 (
  echo.
  echo ==============================================
  echo [LOI] DAY CODE LEN GITHUB THAT BAI!
  echo Vui long kiem tra ket noi mang hoac git pull.
  echo ==============================================
  pause
  exit /b 1
)

echo.
echo ==============================================
echo DA DAY CODE LEN GITHUB THANH CONG!
echo Cho khoang 30-45 giay de Vercel build xong,
echo sau do bam Ctrl + Shift + R de tai lai trang.
echo ==============================================
pause
