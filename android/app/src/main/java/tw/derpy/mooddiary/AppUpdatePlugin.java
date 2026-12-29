package tw.derpy.mooddiary;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * Google Play 的應用程式內更新（做法同檢舉快手）。只對從 Play 安裝的有效，其他的會回報查不到。
 * info()：有沒有新版；start()：Play 從下方跳出更新視窗，同意後背景下載，好了發出 downloaded；
 * complete()：安裝並重新打開。
 */
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private AppUpdateManager manager;
    private final InstallStateUpdatedListener listener = state -> {
        if (state.installStatus() == InstallStatus.DOWNLOADED) notifyListeners("downloaded", new JSObject());
    };

    @Override
    public void load() {
        manager = AppUpdateManagerFactory.create(getContext());
        manager.registerListener(listener);
    }

    @PluginMethod
    public void info(PluginCall call) {
        manager.getAppUpdateInfo()
            .addOnSuccessListener(info -> {
                JSObject r = new JSObject();
                r.put("available", info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE && info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE));
                r.put("downloaded", info.installStatus() == InstallStatus.DOWNLOADED);
                r.put("version", String.valueOf(info.availableVersionCode()));
                call.resolve(r);
            })
            .addOnFailureListener(e -> call.reject("Cannot check", "FAILED"));
    }

    @PluginMethod
    public void start(PluginCall call) {
        manager.getAppUpdateInfo()
            .addOnSuccessListener(info -> {
                if (info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE || !info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)) {
                    call.reject("No update", "FAILED");
                    return;
                }
                manager.startUpdateFlow(info, getActivity(), AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build());
                call.resolve();
            })
            .addOnFailureListener(e -> call.reject("Cannot check", "FAILED"));
    }

    @PluginMethod
    public void complete(PluginCall call) {
        manager.completeUpdate();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (manager != null) manager.unregisterListener(listener);
    }
}
