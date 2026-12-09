package app.founderping.reactnative

import app.founderping.widget.FounderPing
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil

internal object FounderPingModuleImpl {
    const val NAME = "FounderPingReactNative"
    @Volatile
    private var activeHostedPage: String? = null

    fun mount(touchpoint: String) {
        UiThreadUtil.runOnUiThread {
            FounderPing.mount(touchpoint)
        }
    }

    fun setUser(identifier: String?) {
        UiThreadUtil.runOnUiThread {
            FounderPing.setUser(identifier)
        }
    }

    fun deleteData() {
        UiThreadUtil.runOnUiThread {
            FounderPing.deleteData()
        }
    }

    fun goLive() {
        UiThreadUtil.runOnUiThread {
            FounderPing.goLive()
        }
    }

    fun notifyIfLive(
        event: String,
        note: String?,
        hasQuietMs: Boolean,
        quietMs: Double,
    ) {
        val quietValue: Long? = if (hasQuietMs) quietMs.toLong() else null
        UiThreadUtil.runOnUiThread {
            FounderPing.notifyIfLive(event, note = note, quietMs = quietValue)
        }
    }

    fun hide() {
        UiThreadUtil.runOnUiThread {
            FounderPing.hide()
        }
    }

    fun useHostedPageForTesting(reactContext: ReactApplicationContext, url: String) {
        val changed = activeHostedPage != url
        activeHostedPage = url
        FounderPing.useHostedPageForTesting(url)
        if (changed) {
            UiThreadUtil.runOnUiThread {
                reactContext.currentActivity?.recreate()
            }
        }
    }
}
