@echo off
echo ========================================
echo TA NO BOLSO - Gerar APK DEBUG (Rapida)
echo ========================================
echo.

cd /d "%~dp0"

echo [1/2] Limpando cache...
cd android
call gradlew clean --no-daemon
echo.

echo [2/2] Gerando APK Debug...
call gradlew assembleDebug --no-daemon
echo.

echo [3/3] Copiando APK...
if exist "app\build\outputs\apk\debug\app-debug.apk" (
    copy /Y "app\build\outputs\apk\debug\app-debug.apk" "..\TaNoBolso-DEBUG.apk" >nul
    
    if exist "..\TaNoBolso-DEBUG.apk" (
        echo.
        echo ========================================
        echo APK DEBUG GERADA COM SUCESSO!
        echo ========================================
        echo.
        echo Local: %~dp0TaNoBolso-DEBUG.apk
        echo.
        for %%A in ("..\TaNoBolso-DEBUG.apk") do echo Tamanho: %%~zA bytes
        echo.
        echo NOTA: Esta e uma APK de DEBUG (maior e com logs)
        echo Para producao, use gerar-apk-release.bat
        echo.
    ) else (
        echo ERRO: Falha ao copiar APK!
    )
) else (
    echo.
    echo ERRO: APK nao foi gerada!
    echo.
)

cd ..
pause
