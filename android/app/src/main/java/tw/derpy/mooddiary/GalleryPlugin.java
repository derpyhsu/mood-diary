package tw.derpy.mooddiary;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Size;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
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
@CapacitorPlugin(
    name = "Gallery",
    permissions = {
        @Permission(alias = "photos34", strings = { Manifest.permission.READ_MEDIA_IMAGES, "android.permission.READ_MEDIA_VISUAL_USER_SELECTED" }),
        @Permission(alias = "photos33", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
        @Permission(alias = "photosOld", strings = { Manifest.permission.READ_EXTERNAL_STORAGE })
    }
)
public class GalleryPlugin extends Plugin {

    private static final Uri IMAGES = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
    private static final String PARTIAL = "android.permission.READ_MEDIA_VISUAL_USER_SELECTED";
    private final ExecutorService pool = Executors.newFixedThreadPool(3);

    // ── 權限 ──

    private boolean has(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    private String level() {
        if (Build.VERSION.SDK_INT < 33) return has(Manifest.permission.READ_EXTERNAL_STORAGE) ? "all" : "none";
        if (has(Manifest.permission.READ_MEDIA_IMAGES)) return "all";
        return Build.VERSION.SDK_INT >= 34 && has(PARTIAL) ? "some" : "none";
    }

    private void answer(PluginCall call) {
        JSObject result = new JSObject();
        result.put("access", level());
        call.resolve(result);
    }

    @PluginMethod
    public void access(PluginCall call) {
        answer(call);
    }

    @PluginMethod
    public void request(PluginCall call) {
        if ("all".equals(level())) {
            answer(call);
            return;
        }
        String alias = Build.VERSION.SDK_INT >= 34 ? "photos34" : Build.VERSION.SDK_INT == 33 ? "photos33" : "photosOld";
        requestPermissionForAlias(alias, call, "asked");
    }

    @PermissionCallback
    private void asked(PluginCall call) {
        answer(call);
    }

    // ── 列出照片 ──

    private JSObject photo(String id, long taken, String name, long size) {
        JSObject item = new JSObject();
        item.put("id", id);
        item.put("d", taken);
        item.put("n", name == null ? "" : name);
        item.put("s", size);
        return item;
    }

    @PluginMethod
    public void list(PluginCall call) {
        Long from = call.getLong("from");
        Long to = call.getLong("to");
        int offset = call.getInt("offset", 0);
        int limit = call.getInt("limit", 60);
        pool.execute(() -> {
            String[] columns = {
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DATE_TAKEN,
                MediaStore.Images.Media.DATE_ADDED,
                MediaStore.Images.Media.DISPLAY_NAME,
                MediaStore.Images.Media.SIZE
            };
            String where = null;
            List<String> args = new ArrayList<>();
            if (from != null && to != null) {
                // 有些圖沒有拍攝時間，就用加入相簿的時間
                where = "((datetaken >= ? AND datetaken < ?) OR (datetaken IS NULL AND date_added >= ? AND date_added < ?))";
                args.add(String.valueOf(from));
                args.add(String.valueOf(to));
                args.add(String.valueOf(from / 1000));
                args.add(String.valueOf(to / 1000));
                if (Build.VERSION.SDK_INT >= 29) {
                    // 「這天拍的」不含截圖；要放截圖可以從整個相簿挑
                    where += " AND relative_path NOT LIKE ?";
                    args.add("%Screenshot%");
                }
            }
            try (
                Cursor cursor = getContext()
                    .getContentResolver()
                    .query(IMAGES, columns, where, args.isEmpty() ? null : args.toArray(new String[0]), "datetaken DESC, date_added DESC")
            ) {
                JSArray photos = new JSArray();
                int total = cursor == null ? 0 : cursor.getCount();
                if (cursor != null && cursor.moveToPosition(offset)) {
                    do {
                        long taken = cursor.isNull(1) ? cursor.getLong(2) * 1000 : cursor.getLong(1);
                        photos.put(photo(ContentUris.withAppendedId(IMAGES, cursor.getLong(0)).toString(), taken, cursor.getString(3), cursor.getLong(4)));
                    } while (photos.length() < limit && cursor.moveToNext());
                }
                JSObject result = new JSObject();
                result.put("photos", photos);
                result.put("total", total);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Cannot read gallery", e);
            }
        });
    }

    // ── 沒給相簿權限時，用系統的選照片畫面 ──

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
                photos.put(photo(uri.toString(), 0, name, size));
            }
        }
        JSObject result = new JSObject();
        result.put("photos", photos);
        call.resolve(result);
    }

    // ── 縮圖 ──

    @PluginMethod
    public void thumb(PluginCall call) {
        Uri uri = Uri.parse(call.getString("id", ""));
        String name = call.getString("n", "");
        long bytes = call.getLong("s", 0L);
        long taken = call.getLong("d", 0L);
        int size = call.getInt("size", 320);
        pool.execute(() -> {
            try {
                Uri source = locate(uri, name, bytes, taken);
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

    /**
     * 找到日記記下的那一張；真的不在了回傳 null。
     * 換手機後相簿編號會重排，同一個編號可能是別張，所以檔名或大小要對得上，對不上就用檔名＋大小重找。
     */
    private Uri locate(Uri uri, String name, long bytes, long taken) {
        ContentResolver resolver = getContext().getContentResolver();
        if (!uri.toString().startsWith(IMAGES.toString() + "/")) {
            // 系統選照片畫面給的位置：問得到就是還在
            try (Cursor cursor = resolver.query(uri, new String[] { OpenableColumns.SIZE }, null, null, null)) {
                return cursor != null && cursor.moveToFirst() ? uri : null;
            }
        }
        if ("none".equals(level())) throw new SecurityException("no gallery access");
        boolean trash = Build.VERSION.SDK_INT >= 30;
        String[] columns = trash
            ? new String[] { "_display_name", "_size", "datetaken", "is_trashed" }
            : new String[] { "_display_name", "_size", "datetaken" };
        try (Cursor cursor = resolver.query(uri, columns, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                boolean trashed = trash && cursor.getInt(3) == 1;
                boolean same = name.equals(cursor.getString(0)) || (bytes > 0 && bytes == cursor.getLong(1)) || (taken > 0 && taken == cursor.getLong(2));
                if (same) return trashed ? null : uri;
            }
        }
        // 只給部分照片時看不到不代表刪掉了，不要當成不見
        if (name.isEmpty()) return null;
        try (
            Cursor cursor = resolver.query(
                IMAGES,
                new String[] { "_id" },
                "_display_name = ? AND _size = ?",
                new String[] { name, String.valueOf(bytes) },
                null
            )
        ) {
            if (cursor != null && cursor.moveToFirst()) return ContentUris.withAppendedId(IMAGES, cursor.getLong(0));
        }
        if ("some".equals(level())) throw new SecurityException("photo not shared with app");
        return null;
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
