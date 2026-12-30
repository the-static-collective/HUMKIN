@echo off
cd /d "%~dp0"
echo Installing the local Python numerical dependency only.
python -m pip install -r requirements.txt
echo Checking tools. Node.js and FFmpeg must already be installed on PATH.
python --version
node --version
ffmpeg -version
pause
