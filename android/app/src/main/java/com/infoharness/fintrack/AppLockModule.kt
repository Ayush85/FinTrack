package com.infoharness.fintrack

import android.app.KeyguardManager
import android.content.Context
import android.os.Build
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import java.util.concurrent.atomic.AtomicBoolean

/**
 * App lock using the phone's own fingerprint, face unlock, PIN, pattern or password.
 * FinTrack never sees or stores any of these; Android checks them.
 */
class AppLockModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  /** True when the phone has a screen lock, so the app lock can work. */
  @ReactMethod
  fun isAvailable(promise: Promise) {
    val context = reactApplicationContext
    val available =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          BiometricManager.from(context).canAuthenticate(BIOMETRIC_WEAK or DEVICE_CREDENTIAL) ==
              BiometricManager.BIOMETRIC_SUCCESS
        } else {
          // Android 10 and older can't report the PIN case through BiometricManager.
          val keyguard = context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
          keyguard.isDeviceSecure
        }
    promise.resolve(available)
  }

  /** Shows the system unlock prompt. Resolves true when the user unlocked, false otherwise. */
  @ReactMethod
  fun authenticate(title: String, subtitle: String, promise: Promise) {
    val activity = reactApplicationContext.currentActivity as? FragmentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    val settled = AtomicBoolean(false)
    UiThreadUtil.runOnUiThread {
      try {
        val prompt =
            BiometricPrompt(
                activity,
                ContextCompat.getMainExecutor(activity),
                object : BiometricPrompt.AuthenticationCallback() {
                  override fun onAuthenticationSucceeded(
                      result: BiometricPrompt.AuthenticationResult
                  ) {
                    if (settled.compareAndSet(false, true)) promise.resolve(true)
                  }

                  override fun onAuthenticationError(code: Int, message: CharSequence) {
                    if (settled.compareAndSet(false, true)) promise.resolve(false)
                  }
                })
        val info =
            BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setSubtitle(subtitle)
                .setAllowedAuthenticators(BIOMETRIC_WEAK or DEVICE_CREDENTIAL)
                .build()
        prompt.authenticate(info)
      } catch (e: Exception) {
        if (settled.compareAndSet(false, true)) promise.reject(E_FAILED, e)
      }
    }
  }

  companion object {
    const val NAME = "AppLockModule"
    private const val E_FAILED = "E_APP_LOCK"
  }
}
