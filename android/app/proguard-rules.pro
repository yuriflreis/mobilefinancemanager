# ─── React Native ────────────────────────────────────────────────────────────
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactProp <methods>; }
-keepclassmembers class * { @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>; }

# ─── Hermes ──────────────────────────────────────────────────────────────────
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

# ─── WatermelonDB / SQLite ───────────────────────────────────────────────────
-keep class com.nozbe.watermelondb.** { *; }
-keep class org.sqlite.** { *; }
-keep class net.sqlcipher.** { *; }

# ─── react-native-biometrics ─────────────────────────────────────────────────
-keep class com.rnbiometrics.** { *; }

# ─── react-native-push-notification ─────────────────────────────────────────
-keep class com.dieam.reactnativepushnotification.** { *; }

# ─── react-native-fs ─────────────────────────────────────────────────────────
-keep class com.rnfs.** { *; }

# ─── react-native-share ──────────────────────────────────────────────────────
-keep class cl.json.** { *; }

# ─── react-native-vector-icons ───────────────────────────────────────────────
-keep class com.horcrux.svg.** { *; }

# ─── react-native-image-picker ───────────────────────────────────────────────
-keep class com.imagepicker.** { *; }

# ─── AsyncStorage ────────────────────────────────────────────────────────────
-keep class com.reactnativecommunity.asyncstorage.** { *; }

# ─── Geral Android ───────────────────────────────────────────────────────────
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-keep public class * extends java.lang.Exception
-keepclassmembers class * extends android.content.Context {
    public void *(android.view.View);
    public void *(android.view.MenuItem);
}
