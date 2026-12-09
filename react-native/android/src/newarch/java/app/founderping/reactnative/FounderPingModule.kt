package app.founderping.reactnative

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = FounderPingModuleImpl.NAME)
class FounderPingModule(
    reactContext: ReactApplicationContext,
) : NativeFounderPingSpec(reactContext) {
    override fun getName(): String = FounderPingModuleImpl.NAME

    override fun mount(touchpoint: String) {
        FounderPingModuleImpl.mount(touchpoint)
    }

    override fun setUser(identifier: String?) {
        FounderPingModuleImpl.setUser(identifier)
    }

    override fun deleteData() {
        FounderPingModuleImpl.deleteData()
    }

    override fun goLive() {
        FounderPingModuleImpl.goLive()
    }

    override fun notifyIfLive(
        event: String,
        note: String?,
        hasQuietMs: Boolean,
        quietMs: Double,
    ) {
        FounderPingModuleImpl.notifyIfLive(event, note, hasQuietMs, quietMs)
    }

    override fun hide() {
        FounderPingModuleImpl.hide()
    }

    override fun useHostedPageForTesting(url: String) {
        FounderPingModuleImpl.useHostedPageForTesting(reactApplicationContext, url)
    }
}
