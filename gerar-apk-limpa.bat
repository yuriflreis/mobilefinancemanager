@echo off
echo ========================================
echo TA NO BOLSO - LIMPAR TUDO E GERAR APK
echo ========================================
echo.

cd /d "%~dp0"

echo [1/6] Parando Metro Bundler...
taskkill /F /IM node.exe 2>nul
timeout /t 2 >nul
echo.

echo [2/6] Limpando cache do Metro...
if exist "%LOCALAPPDATA%\Temp\metro-*" rd /s /q "%LOCALAPPDATA%\Temp\metro-*" 2>nul
if exist "%LOCALAPPDATA%\Temp\react-native-*" rd /s /q "%LOCALAPPDATA%\Temp\react-native-*" 2>nul
if exist "%TEMP%\metro-*" rd /s /q "%TEMP%\metro-*" 2>nul
if exist "%TEMP%\react-*" rd /s /q "%TEMP%\react-*" 2>nul
echo.

echo [3/6] Limpando cache do React Native...
call npx react-native clean
echo.

echo [4/6] Limpando build do Android...
cd android
call gradlew clean --no-daemon
cd ..
echo.

echo [5/6] Gerando bundle JavaScript atualizado...
call npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
echo.

echo [6/6] Compilando APK com bundle atualizado...
cd android
call gradlew assembleDebug --no-daemon
echo.

echo [7/7] Copiando APK...
if exist "app\build\outputs\apk\debug\app-debug.apk" (
    copy /Y "app\build\outputs\apk\debug\app-debug.apk" "..\TaNoBolso-DEBUG.apk" >nul
    
    if exist "..\TaNoBolso-DEBUG.apk" (
        echo.
        echo ========================================
        echo APK ATUALIZADA GERADA COM SUCESSO!
        echo ========================================
        echo.
        echo Local: %~dp0TaNoBolso-DEBUG.apk
        echo.
        for %%A in ("..\TaNoBolso-DEBUG.apk") do (
            echo Tamanho: %%~zA bytes
            echo Data: %%~tA
        )
        echo.
        echo Agora a APK esta com TODAS as atualizacoes!
        echo.
    )
) else (
    echo ERRO: APK nao foi gerada!
)

cd ..
pause
