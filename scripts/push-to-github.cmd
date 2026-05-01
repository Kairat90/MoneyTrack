@echo off
chcp 65001 >nul
cd /d "%~dp0.."

if not exist .git (
  echo Initializing git...
  git init
)

git remote remove origin 2>nul
git remote add origin https://github.com/Kairat90/MoneyTrack.git

git add -A
git status

git commit -m "Initial commit: MoneyTrack (Expo finance app)"
if errorlevel 1 (
  echo No new changes to commit, or commit failed. Showing last commit:
  git log -1 --oneline 2>nul
)

git branch -M main
git push -u origin main

echo.
git status
git remote -v
pause
