@echo off
rem Opens the finished portfolio in a window of its own, with the music on from the first moment.
rem A normal browser window keeps every page silent until the first click. This window is told not to wait,
rem and it keeps its own small profile in the temporary folder, so your normal browser stays as it is.
setlocal
set "page=%~dp0dist-single\index.html"
if not exist "%page%" (
  echo The finished page is missing. Run "npm run build:single" in this folder first.
  pause
  exit /b 1
)
set "browser="
for %%b in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\BraveSoftware\Brave-Browser\Application\brave.exe") do if not defined browser if exist "%%~b" set "browser=%%~b"
if not defined browser (
  start "" "%page%"
  exit /b
)
start "" "%browser%" --app="file:///%page:\=/%" --user-data-dir="%TEMP%\somesh-portfolio" --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check --start-maximized %*
