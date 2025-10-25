# 🚀 GUIA: Como Gerar a APK

## ✅ Método Mais Rápido (Recomendado)

**Execute o script automatizado:**

```bash
gerar-apk.bat
```

Este script irá:
1. Limpar builds anteriores
2. Gerar a APK Release
3. Copiar para a raiz do projeto com o nome `MobileFinanceManager-v1.1.0.apk`

---

## 📋 Método Manual (Caso prefira)

### **Passo 1: Abrir terminal na pasta do projeto**
```bash
cd D:\GIT\mobile-finance-manager\MobileFinanceManager
```

### **Passo 2: Navegar para a pasta android**
```bash
cd android
```

### **Passo 3: Limpar build anterior (opcional, mas recomendado)**
```bash
gradlew clean
```

### **Passo 4: Gerar a APK**
```bash
gradlew assembleRelease
```

### **Passo 5: Localizar a APK gerada**
A APK estará em:
```
android\app\build\outputs\apk\release\app-release.apk
```

---

## 📦 Após Gerar a APK

### **Instalar no celular:**

**Opção 1 - USB:**
```bash
adb install app-release.apk
```

**Opção 2 - Transferir arquivo:**
- Copie `app-release.apk` para o celular
- Abra o arquivo no celular
- Permita instalação de fontes desconhecidas
- Instale

---

## ⚠️ Observações Importantes

### **APK de Debug vs Release:**
- **Debug:** Gerada com `gradlew assembleDebug` (tamanho maior, com logs)
- **Release:** Gerada com `gradlew assembleRelease` (otimizada, menor)

### **Assinatura da APK:**
Atualmente usa a assinatura de debug (`debug.keystore`). Para publicar na Play Store:
1. Crie um keystore próprio
2. Configure em `android/app/build.gradle`
3. Use `gradlew bundleRelease` para gerar AAB

### **Tamanho esperado:**
- **Com debug:** ~60-80 MB
- **Release otimizada:** ~30-50 MB
- **Release com splits (por ABI):** ~15-25 MB por APK

---

## 🐛 Solução de Problemas

### **Erro: "JAVA_HOME not set"**
Configure a variável de ambiente:
```
set JAVA_HOME=C:\Program Files\Java\jdk-17
```

### **Erro: "SDK location not found"**
Crie o arquivo `android/local.properties`:
```
sdk.dir=C\:\\Users\\SeuUsuario\\AppData\\Local\\Android\\Sdk
```

### **Erro: "Build failed"**
1. Execute `gradlew clean`
2. Tente novamente
3. Verifique o log de erro completo

### **APK muito grande?**
Para reduzir o tamanho, habilite splits por ABI em `build.gradle`:
```gradle
splits {
    abi {
        enable true
        reset()
        include 'armeabi-v7a', 'arm64-v8a'
        universalApk false
    }
}
```

---

## 📱 Versão Atual

**Versão:** 1.1.0  
**Build:** 1  
**Package:** com.mobilefinancemanager

Para alterar, edite em `android/app/build.gradle`:
```gradle
defaultConfig {
    versionCode 1
    versionName "1.1.0"
}
```

---

**✅ Pronto! Seu app está empacotado e pronto para instalar!**
