package com.infoharness.fintrack

import android.content.Intent
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.io.File

/**
 * Writes an export (CSV or PDF) to the app's cache and opens the share sheet, so the user
 * chooses where it goes. Nothing is uploaded by FinTrack itself.
 */
class ExportModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun shareText(fileName: String, mimeType: String, content: String, promise: Promise) {
    try {
      val file = exportFile(fileName)
      file.writeText(content, Charsets.UTF_8)
      share(file, mimeType)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject(E_EXPORT, e)
    }
  }

  /** Draws a simple table on A4 pages. rows[0] is the header. */
  @ReactMethod
  fun sharePdf(fileName: String, title: String, rows: ReadableArray, promise: Promise) {
    try {
      val table = (0 until rows.size()).map { i ->
        val row = rows.getArray(i)!!
        (0 until row.size()).map { j -> row.getString(j) ?: "" }
      }
      val file = exportFile(fileName)
      writePdf(file, title, table)
      share(file, "application/pdf")
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject(E_EXPORT, e)
    }
  }

  private fun exportFile(fileName: String): File {
    val dir = File(reactApplicationContext.cacheDir, "exports")
    dir.mkdirs()
    // Old exports are removed so they don't pile up.
    dir.listFiles()?.forEach { it.delete() }
    return File(dir, fileName.replace(Regex("[^A-Za-z0-9._-]"), "_"))
  }

  private fun share(file: File, mimeType: String) {
    val context = reactApplicationContext
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.exports", file)
    val send =
        Intent(Intent.ACTION_SEND).apply {
          type = mimeType
          putExtra(Intent.EXTRA_STREAM, uri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    val chooser =
        Intent.createChooser(send, "Share export").apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    (context.currentActivity ?: context).startActivity(chooser)
  }

  private fun writePdf(file: File, title: String, table: List<List<String>>) {
    val pageWidth = 595
    val pageHeight = 842
    val margin = 36f
    val lineHeight = 16f
    // Column widths as shares of the printable width; matches EXPORT_HEADER in JS.
    val weights = floatArrayOf(0.11f, 0.09f, 0.11f, 0.09f, 0.14f, 0.16f, 0.16f, 0.14f)
    val usable = pageWidth - 2 * margin
    val text = Paint().apply { textSize = 9f; isAntiAlias = true }
    val bold = Paint(text).apply { typeface = Typeface.DEFAULT_BOLD }
    val heading = Paint(bold).apply { textSize = 14f }

    val doc = PdfDocument()
    var pageNo = 0
    var page: PdfDocument.Page? = null
    var y = 0f

    fun newPage() {
      page?.let { doc.finishPage(it) }
      pageNo += 1
      page = doc.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNo).create())
      y = margin
      if (pageNo == 1) {
        y += 14f
        page!!.canvas.drawText(title, margin, y, heading)
        y += lineHeight
      }
    }

    fun drawRow(cells: List<String>, paint: Paint) {
      if (page == null || y + lineHeight > pageHeight - margin) newPage()
      y += lineHeight
      var x = margin
      cells.forEachIndexed { i, cell ->
        val width = usable * weights.getOrElse(i) { 0.1f }
        val fit = paint.breakText(cell, true, width - 4f, null)
        page!!.canvas.drawText(cell.take(fit), x, y, paint)
        x += width
      }
    }

    val header = table.firstOrNull() ?: emptyList()
    table.forEachIndexed { i, row ->
      // Repeat the header at the top of each new page.
      if (i > 0 && y + lineHeight > pageHeight - margin) {
        newPage()
        drawRow(header, bold)
      }
      drawRow(row, if (i == 0) bold else text)
    }
    if (page == null) newPage()
    doc.finishPage(page!!)
    file.outputStream().use { doc.writeTo(it) }
    doc.close()
  }

  companion object {
    const val NAME = "ExportModule"
    private const val E_EXPORT = "E_EXPORT"
  }
}
