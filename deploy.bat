@echo off
chcp 65001 > nul
cd /d "%~dp0"

echo ===================================================================
echo                     sumeitideas.com Deploy Helper
echo ===================================================================
echo.

if not exist "package.json" (
    echo Error: package.json not found. Run this from the project root.
    echo.
    pause
    exit /b 1
)

git --version >nul 2>&1
if errorlevel 1 (
    echo Error: git is not installed or not in PATH.
    echo.
    pause
    exit /b 1
)

set "has_changes="
for /f "delims=" %%i in ('git status --porcelain') do set has_changes=1
if not defined has_changes (
    echo Nothing to commit. Working tree is clean.
    echo.
    pause
    exit /b 0
)

echo === Changes to be committed ===
echo.
git status --short
echo.

echo ===================================================================
set "commit_msg="
set /p commit_msg="Commit message: "

if not defined commit_msg (
    echo.
    echo Aborted: empty commit message.
    echo.
    pause
    exit /b 1
)

echo.
echo === Staging changes ===
git add .

echo.
echo === Creating commit ===
git commit -m "%commit_msg%"
if errorlevel 1 (
    echo.
    echo Commit failed.
    echo.
    pause
    exit /b 1
)

echo.
echo === Pushing to GitHub ===
git push origin main
if errorlevel 1 (
    echo.
    echo Push failed. Check the error above.
    echo.
    pause
    exit /b 1
)

echo.
echo ===================================================================
echo Pushed to GitHub. Cloudflare will rebuild automatically.
echo https://github.com/ideas9009/sumeitideas/commits/main
echo ===================================================================
echo.
pause
exit /b 0
