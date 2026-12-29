package tw.derpy.mooddiary;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdatePlugin.class);
        registerPlugin(DeviceLockPlugin.class);
        registerPlugin(GalleryPlugin.class);
        registerPlugin(WindowTintPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
