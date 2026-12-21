package com.infoharness.fintrack

import android.Manifest
import android.content.pm.PackageManager
import android.provider.Telephony
import android.util.Log
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Reads the SMS inbox on the device. Nothing read here leaves the device.
 *
 * Messages from personal phone numbers are skipped here, so they never reach JavaScript.
 * Banks, wallets and telecoms send from alphanumeric sender IDs or short codes.
 *
 * Note: on Android 17 (API 37) and later, apps that target API 37 cannot see SMS that contain
 * a one-time password until about 3 hours after they arrive. FinTrack skips OTP messages, so
 * this does not affect transaction alerts.
 */
class SMSModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  /**
   * @param sinceMillis only return messages received at or after this time (0 = all)
   * @param limit the most messages to return, newest first (0 = no limit)
   */
  @ReactMethod
  fun getMessages(sinceMillis: Double, limit: Double, promise: Promise) {
    val context = reactApplicationContext
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_SMS) !=
        PackageManager.PERMISSION_GRANTED) {
      promise.reject(E_PERMISSION, "READ_SMS permission is not granted")
      return
    }

    val maxCount = if (limit > 0) limit.toInt() else Int.MAX_VALUE
    val since = sinceMillis.toLong()
    val selection = if (since > 0) "${Telephony.Sms.DATE} >= ?" else null
    val selectionArgs = if (since > 0) arrayOf(since.toString()) else null

    try {
      val cursor =
          context.contentResolver.query(
              Telephony.Sms.Inbox.CONTENT_URI,
              arrayOf(Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE),
              selection,
              selectionArgs,
              Telephony.Sms.DEFAULT_SORT_ORDER,
          )
      if (cursor == null) {
        promise.reject(E_READ, "The SMS inbox is not available on this device")
        return
      }

      val result = Arguments.createArray()
      cursor.use {
        val addressIdx = it.getColumnIndexOrThrow(Telephony.Sms.ADDRESS)
        val bodyIdx = it.getColumnIndexOrThrow(Telephony.Sms.BODY)
        val dateIdx = it.getColumnIndexOrThrow(Telephony.Sms.DATE)
        var count = 0
        while (count < maxCount && it.moveToNext()) {
          // Both columns can be null (drafts, MMS stubs, some OEM inboxes).
          val address = it.getString(addressIdx) ?: continue
          val body = it.getString(bodyIdx) ?: continue
          if (isPersonalNumber(address)) continue

          result.pushMap(
              Arguments.createMap().apply {
                putString("address", address)
                putString("body", body)
                // JS numbers are doubles; epoch millis fit exactly.
                putDouble("date", it.getLong(dateIdx).toDouble())
              })
          count++
        }
      }
      promise.resolve(result)
    } catch (e: SecurityException) {
      promise.reject(E_PERMISSION, "READ_SMS permission was revoked", e)
    } catch (e: Exception) {
      // Never log message content.
      Log.e(NAME, "Failed to read SMS: ${e.javaClass.simpleName}")
      promise.reject(E_READ, "Failed to read SMS", e)
    }
  }

  companion object {
    const val NAME = "SMSModule"
    private const val E_PERMISSION = "E_SMS_PERMISSION"
    private const val E_READ = "E_SMS_READ"

    /** A full phone number (7+ digits, optional + and separators), not a short code. */
    private val PERSONAL_NUMBER = Regex("^\\+?[0-9][0-9 ()-]{6,}$")

    fun isPersonalNumber(address: String): Boolean = PERSONAL_NUMBER.matches(address.trim())
  }
}
