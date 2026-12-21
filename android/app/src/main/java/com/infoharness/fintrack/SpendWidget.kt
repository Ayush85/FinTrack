package com.infoharness.fintrack

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Home screen widget with today's spending. The app works out the totals (it owns the SMS
 * parsing, edits and manual entries) and hands them over through [WidgetModule]. The widget
 * never reads SMS itself; if the day has changed since the app last ran, it asks to open it.
 */
class SpendWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = buildViews(context)
    ids.forEach { manager.updateAppWidget(it, views) }
  }

  companion object {
    private const val PREFS = "fintrack_widget"

    private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    private fun money(amount: Double): String {
      val format = NumberFormat.getNumberInstance(Locale("en", "IN"))
      format.minimumFractionDigits = 2
      format.maximumFractionDigits = 2
      return "NPR ${format.format(amount)}"
    }

    fun save(context: Context, day: String, today: Double, month: Double, hidden: Boolean) {
      context
          .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
          .edit()
          .putString("day", day)
          .putFloat("today", today.toFloat())
          .putFloat("month", month.toFloat())
          .putBoolean("hidden", hidden)
          .apply()
      refreshAll(context)
    }

    fun buildViews(context: Context): RemoteViews {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val views = RemoteViews(context.packageName, R.layout.widget_spend)
      val day = prefs.getString("day", null)
      when {
        prefs.getBoolean("hidden", false) -> {
          views.setTextViewText(R.id.widget_today_amount, "•••")
          views.setTextViewText(R.id.widget_month, context.getString(R.string.widget_hidden))
        }
        day == today() -> {
          views.setTextViewText(
              R.id.widget_today_amount, money(prefs.getFloat("today", 0f).toDouble()))
          views.setTextViewText(
              R.id.widget_month, "This month ${money(prefs.getFloat("month", 0f).toDouble())}")
        }
        else -> {
          views.setTextViewText(R.id.widget_today_amount, "NPR —")
          views.setTextViewText(R.id.widget_month, context.getString(R.string.widget_open))
        }
      }
      val open =
          PendingIntent.getActivity(
              context,
              0,
              Intent(context, MainActivity::class.java)
                  .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
              PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      views.setOnClickPendingIntent(R.id.widget_root, open)
      return views
    }

    fun refreshAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, SpendWidgetProvider::class.java))
      if (ids.isNotEmpty()) {
        val views = buildViews(context)
        ids.forEach { manager.updateAppWidget(it, views) }
      }
    }
  }
}

/** Lets the app hand today's totals to the widget. */
class WidgetModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "WidgetModule"

  @ReactMethod
  fun update(day: String, today: Double, month: Double, hidden: Boolean) {
    SpendWidgetProvider.save(reactApplicationContext, day, today, month, hidden)
  }
}
