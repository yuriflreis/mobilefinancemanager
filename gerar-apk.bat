@echo off
echo ========================================
echo TA NO BOLSO - Gerar APK RELEASE
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] Limpando build anterior...
cd android
call gradlew clean --no-daemon
echo.

echo [2/3] Gerando APK Release (pode demorar 5-10 min)...
call gradlew assembleRelease --no-daemon -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
echo.

echo [3/3] Copiando APK...
if exist "app\build\outputs\apk\release\app-release.apk" (
    copy "app\build\outputs\apk\release\app-release.apk" "..\TaNoBolso-v1.1.0.apk"
    echo.
    echo ========================================
    echo APK GERADA COM SUCESSO!
    echo ========================================
    echo.
    echo Local: %~dp0TaNoBolso-v1.1.0.apk
    echo.
    echo Tamanho:
    dir "%~dp0TaNoBolso-v1.1.0.apk" | find "TaNoBolso"
    echo.
) else (
    echo.
    echo ERRO: APK nao foi gerada!
    echo Tente usar gerar-apk-debug.bat
    echo.
)

cd ..
pause
