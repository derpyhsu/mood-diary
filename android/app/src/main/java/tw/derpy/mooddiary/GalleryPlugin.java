package tw.derpy.mooddiary;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Size;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** 讀手機相簿。只讀：日記裡存的是相簿位置，不複製原圖、不修改、不上傳。 */
@CapacitorPlugin(name = "Gallery")
public class GalleryPlugin extends Plugin {

    private final ExecutorService pool = Executors.newFixedThreadPool(3);

    private JSObject photo(String id, long taken, String name, long size) {
        JSObject item = new JSObject();
        item.put("id", id);
        item.put("d", taken);
        item.put("n", name == null ? "" : name);
        item.put("s", size);
        return item;
    }

    // ── 系統的選照片畫面：使用者挑了哪幾張，App 才看得到哪幾張 ──

    @PluginMethod
    public void pick(PluginCall call) {
        Intent intent;
        if (Build.VERSION.SDK_INT >= 33) {
            intent = new Intent(MediaStore.ACTION_PICK_IMAGES);
            intent.setType("image/*");
            intent.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, Math.min(20, MediaStore.getPickImagesMaxLimit()));
        } else {
            intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("image/*");
            intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        }
        startActivityForResult(call, intent, "picked");
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult activityResult) {
        if (call == null) return;
        JSArray photos = new JSArray();
        Intent data = activityResult.getData();
        if (activityResult.getResultCode() == Activity.RESULT_OK && data != null) {
            List<Uri> uris = new ArrayList<>();
            ClipData clip = data.getClipData();
            if (clip != null) {
                for (int i = 0; i < clip.getItemCount(); i++) uris.add(clip.getItemAt(i).getUri());
            } else if (data.getData() != null) {
                uris.add(data.getData());
            }
            ContentResolver resolver = getContext().getContentResolver();
            for (Uri uri : uris) {
                try {
                    // 重開機後也還讀得到
                    resolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                } catch (SecurityException e) {
                    continue;
                }
                String name = "";
                long size = 0;
                try (Cursor cursor = resolver.query(uri, new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }, null, null, null)) {
                    if (cursor != null && cursor.moveToFirst()) {
                        name = cursor.getString(0);
                        size = cursor.getLong(1);
                    }
                } catch (Exception ignored) {
                    // 拿不到檔名不影響顯示
                }
                photos.put(photo(uri.toString(), taken(resolver, uri), name, size));
            }
        }
        JSObject result = new JSObject();
        result.put("photos", photos);
        call.resolve(result);
    }

    /** 拍攝時間；有些來源不提供，就回 0。 */
    private long taken(ContentResolver resolver, Uri uri) {
        try (Cursor cursor = resolver.query(uri, new String[] { "date_taken_ms" }, null, null, null)) {
            return cursor != null && cursor.moveToFirst() && !cursor.isNull(0) ? cursor.getLong(0) : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    // ── 縮圖 ──

    @PluginMethod
    public void thumb(PluginCall call) {
        Uri uri = Uri.parse(call.getString("id", ""));
        long bytes = call.getLong("s", 0L);
        int size = call.getInt("size", 320);
        pool.execute(() -> {
            try {
                Uri source = exists(uri) ? uri : null;
                if (source == null) {
                    call.reject("Photo is gone", "GONE");
                    return;
                }
                File folder = new File(getContext().getCacheDir(), "thumbs");
                if (!folder.exists() && !folder.mkdirs()) throw new IOException("no cache folder");
                File file = new File(folder, Integer.toHexString(source.toString().hashCode()) + "-" + bytes + "-" + size + ".jpg");
                if (!file.exists()) {
                    Bitmap bitmap = decode(source, size);
                    File part = File.createTempFile("thumb", ".part", folder);
                    try (FileOutputStream out = new FileOutputStream(part)) {
                        bitmap.compress(Bitmap.CompressFormat.JPEG, 88, out);
                    }
                    bitmap.recycle();
                    if (!part.renameTo(file)) throw new IOException("cannot store thumbnail");
                }
                JSObject result = new JSObject();
                result.put("path", "file://" + file.getAbsolutePath());
                call.resolve(result);
            } catch (FileNotFoundException e) {
                call.reject("Photo is gone", "GONE");
            } catch (SecurityException e) {
                call.reject("No access", "DENIED");
            } catch (Exception | OutOfMemoryError e) {
                call.reject("Cannot open photo", "FAILED");
            }
        });
    }

    /** 問得到就是還在相簿裡。 */
    private boolean exists(Uri uri) {
        try (Cursor cursor = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.SIZE }, null, null, null)) {
            return cursor != null && cursor.moveToFirst();
        }
    }

    private Bitmap decode(Uri uri, int size) throws IOException {
        ContentResolver resolver = getContext().getContentResolver();
        if (Build.VERSION.SDK_INT >= 29) return resolver.loadThumbnail(uri, new Size(size, size), null);
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inJustDecodeBounds = true;
        try (InputStream in = resolver.openInputStream(uri)) {
            BitmapFactory.decodeStream(in, null, options);
        }
        options.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, Math.max(options.outWidth, options.outHeight) / size)));
        options.inJustDecodeBounds = false;
        try (InputStream in = resolver.openInputStream(uri)) {
            Bitmap bitmap = BitmapFactory.decodeStream(in, null, options);
            if (bitmap == null) throw new IOException("cannot decode");
            return bitmap;
        }
    }
}
