package tw.derpy.mooddiary;

import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 系統網頁元件較舊時，狀態列後面不是網頁而是視窗底色；讓它跟著畫面走，字才看得見。 */
@CapacitorPlugin(name = "WindowTint")
public class WindowTintPlugin extends Plugin {

    private Integer color;

    @PluginMethod
    public void set(PluginCall call) {
        color = Color.parseColor(call.getString("color", "#f5f5f8"));
        getActivity().runOnUiThread(() -> {
            paint();
            call.resolve();
        });
    }

    private void paint() {
        if (color != null) getActivity().getWindow().setBackgroundDrawable(new ColorDrawable(color));
    }

    /** 系統切換深淺色會把視窗底色改回預設，再蓋一次。 */
    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        getActivity().getWindow().getDecorView().post(this::paint);
    }
}
