package tw.derpy.mooddiary;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 系統網頁元件較舊時，狀態列後面不是網頁而是視窗底色；讓它跟著畫面走，字才看得見。 */
@CapacitorPlugin(name = "WindowTint")
public class WindowTintPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        int color = Color.parseColor(call.getString("color", "#f5f5f8"));
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().setBackgroundDrawable(new ColorDrawable(color));
            call.resolve();
        });
    }
}
