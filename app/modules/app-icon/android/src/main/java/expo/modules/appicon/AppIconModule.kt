package expo.modules.appicon

import android.content.ComponentName
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Switches the launcher icon between activity-aliases declared by plugins/withAppIcons.js:
// <package>.MainActivityDefault (enabled by default) and <package>.MainActivityClassic.
class AppIconModule : Module() {
  private val icons = listOf("default", "classic")

  private fun alias(pkg: String, name: String) =
    ComponentName(pkg, pkg + ".MainActivity" + name.replaceFirstChar { it.uppercase() })

  override fun definition() = ModuleDefinition {
    Name("AppIcon")

    Function("getIcon") {
      val ctx = appContext.reactContext ?: return@Function "default"
      val state = ctx.packageManager.getComponentEnabledSetting(alias(ctx.packageName, "classic"))
      if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) "classic" else "default"
    }

    Function("setIcon") { name: String ->
      val ctx = appContext.reactContext ?: return@Function false
      if (name !in icons) return@Function false
      val pm = ctx.packageManager
      // enable the chosen icon first so the app always has one launcher entry
      pm.setComponentEnabledSetting(alias(ctx.packageName, name),
        PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
      for (other in icons) if (other != name) {
        pm.setComponentEnabledSetting(alias(ctx.packageName, other),
          PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
      }
      true
    }
  }
}
