package app.founderping.reactnative

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = FounderPingModuleImpl.NAME)
class FounderPingModule(
    reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
    override fun getName(): String = FounderPingModuleImpl.NAME

    @ReactMethod
    fun mount(touchpoint: String) {
        FounderPingModuleImpl.mount(touchpoint)
    }

    @ReactMethod
    fun setUser(identifier: String?) {
        FounderPingModuleImpl.setUser(identifier)
    }

    @ReactMethod
    fun deleteData() {
        FounderPingModuleImpl.deleteData()
    }

    @ReactMethod
    fun goLive() {
        FounderPingModuleImpl.goLive()
    }

    @ReactMethod
    fun notifyIfLive(
        event: String,
        note: String?,
        hasQuietMs: Boolean,
        quietMs: Double,
    ) {
        FounderPingModuleImpl.notifyIfLive(event, note, hasQuietMs, quietMs)
    }

    @ReactMethod
    fun hide() {
        FounderPingModuleImpl.hide()
    }

    @ReactMethod
    fun useHostedPageForTesting(url: String) {
        FounderPingModuleImpl.useHostedPageForTesting(reactApplicationContext, url)
    }
}
