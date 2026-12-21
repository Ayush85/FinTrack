# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# FinTrack's SMS reader is called from JavaScript by name, so R8 must keep it.
-keep class com.infoharness.fintrack.SMSModule { *; }
-keep class com.infoharness.fintrack.SMSPackage { *; }
-keep class com.infoharness.fintrack.AppLockModule { *; }
-keep class com.infoharness.fintrack.ExportModule { *; }
-keep class com.infoharness.fintrack.WidgetModule { *; }
-keep class com.infoharness.fintrack.SpendWidgetProvider { *; }
-keepclassmembers class * extends com.facebook.react.bridge.BaseJavaModule {
    @com.facebook.react.bridge.ReactMethod *;
}
