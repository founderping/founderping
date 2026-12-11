package app.founderping.widget

import android.app.Activity
import android.app.Application
import android.os.Bundle
import android.os.Handler
import android.os.Looper

/**
 * One [Overlay] per activity, and which of them a call is for. A call for a
 * screen that is finishing, or for no screen, waits for the next one — so a
 * mount on the way out shows where the user lands.
 *
 * Lifecycle callbacks are on the UI thread and calls are posted there. [widget]
 * is the exception: [useHostedPage] sets it from the caller's thread.
 */
internal class Overlays(
    private val application: Application,
    /** What the next overlay is made with. */
    @Volatile private var widget: WidgetConfig,
) : Application.ActivityLifecycleCallbacks {

    private val main = Handler(Looper.getMainLooper())
    private val overlays = HashMap<Activity, Overlay>()
    private var front: Activity? = null
    private val waiting = PendingCalls()
    @Volatile private var running = true

    init {
        application.registerActivityLifecycleCallbacks(this)
    }

    /**
     * Posted even from the UI thread, so a `finish()` right after the call has
     * marked the screen as leaving.
     */
    fun send(script: String) {
        main.post {
            guarded {
                val target = front?.takeUnless { it.isFinishing }?.let(overlays::get)
                if (target != null) target.send(script) else waiting.add(script)
            }
        }
    }

    fun crashRenderer() {
        main.post { guarded { front?.let(overlays::get)?.crashRenderer() } }
    }

    /**
     * Overlays made from now on, and any already-open overlay showing a
     * different page. Set synchronously first so an activity whose
     * `onActivityStarted` runs right after `onCreate` builds with the new page.
     */
    fun useHostedPage(page: String) {
        widget = widget.withHostedPage(page)
        main.post {
            guarded {
                if (!running) return@guarded
                val targetWidget = widget
                for ((activity, existing) in overlays.entries.toList()) {
                    if (existing.hostedPage == targetWidget.hostedPage) continue
                    val wasStopped = existing.isStopped
                    overlays.remove(activity)?.destroy()
                    if (activity.isFinishing || activity.isDestroyed) continue
                    val replacement = Overlay(activity, targetWidget)
                    if (wasStopped) replacement.stopped()
                    overlays[activity] = replacement
                    if (activity === front) waiting.drainTo(replacement::send)
                }
            }
        }
    }

    /**
     * For good. Removal is posted: the failure may be inside an overlay
     * mid-touch, and pulling it out then crashes the framework.
     */
    fun stop() {
        running = false
        application.unregisterActivityLifecycleCallbacks(this)
        main.post {
            for (overlay in overlays.values) guarded { overlay.destroy() }
            overlays.clear()
            front = null
        }
    }

    /**
     * Started, not created: `setContentView` runs in `onCreate` and empties the
     * view the overlay goes into.
     */
    override fun onActivityStarted(activity: Activity) = guarded {
        if (activity !in overlays) overlays[activity] = Overlay(activity, widget)
    }

    override fun onActivityResumed(activity: Activity) = guarded {
        front = activity
        val overlay = overlays[activity] ?: return@guarded
        overlay.resumed()
        waiting.drainTo(overlay::send)
    }

    override fun onActivityPaused(activity: Activity) = guarded {
        if (front === activity) front = null
    }

    override fun onActivityDestroyed(activity: Activity) = guarded {
        overlays.remove(activity)?.destroy()
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityStopped(activity: Activity) = guarded {
        overlays[activity]?.stopped()
    }

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
}
