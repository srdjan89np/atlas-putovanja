package rs.atlasputovanja.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Uvoz država iz slika: korisnik bira slike, a aplikacija na telefonu čita samo GPS i datum snimanja (EXIF).
 * Slike se ne kopiraju i ne šalju nikuda. Bez dozvole ACCESS_MEDIA_LOCATION Android briše lokaciju iz slika,
 * pa se dozvola traži pre izbora; ako je korisnik odbije, uvoz radi samo za slike koje lokaciju još imaju.
 */
@CapacitorPlugin(
    name = "AtlasPhotos",
    permissions = { @Permission(strings = { Manifest.permission.ACCESS_MEDIA_LOCATION }, alias = "mediaLocation") }
)
public class AtlasPhotosPlugin extends Plugin {
    private static final int MAX = 3000;

    @PluginMethod
    public void pick(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 29 && getPermissionState("mediaLocation") != PermissionState.GRANTED) {
            requestPermissionForAlias("mediaLocation", call, "permDone");
        } else {
            launch(call);
        }
    }

    @PermissionCallback
    private void permDone(PluginCall call) { launch(call); }

    private void launch(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("image/*");
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(call, i, "picked");
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject r = new JSObject(); r.put("photos", new JSArray()); r.put("picked", 0); r.put("cancelled", true);
            call.resolve(r); return;
        }
        final Intent data = result.getData();
        final List<Uri> uris = new ArrayList<>();
        ClipData clip = data.getClipData();
        if (clip != null) { for (int k = 0; k < clip.getItemCount() && uris.size() < MAX; k++) uris.add(clip.getItemAt(k).getUri()); }
        else if (data.getData() != null) uris.add(data.getData());
        final boolean located = Build.VERSION.SDK_INT < 29 || getPermissionState("mediaLocation") == PermissionState.GRANTED;
        new Thread(() -> {
            Context ctx = getContext();
            JSArray out = new JSArray();
            int noGps = 0;
            for (Uri u : uris) {
                Uri src = u;
                if (Build.VERSION.SDK_INT >= 29 && located) {
                    try { Uri m = MediaStore.getMediaUri(ctx, u); if (m != null) src = MediaStore.setRequireOriginal(m); } catch (Exception ignored) {}
                }
                InputStream in = null;
                try {
                    try { in = ctx.getContentResolver().openInputStream(src); }
                    catch (Exception e) { in = ctx.getContentResolver().openInputStream(u); }
                    if (in == null) { noGps++; continue; }
                    ExifInterface ex = new ExifInterface(in);
                    float[] ll = new float[2];
                    if (ex.getLatLong(ll) && !(ll[0] == 0f && ll[1] == 0f)) {
                        JSObject o = new JSObject();
                        o.put("lat", (double) ll[0]); o.put("lon", (double) ll[1]);
                        String d = ex.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
                        if (d == null) d = ex.getAttribute(ExifInterface.TAG_DATETIME);
                        if (d != null) o.put("date", d);
                        out.put(o);
                    } else noGps++;
                } catch (Exception e) { noGps++; }
                finally { if (in != null) try { in.close(); } catch (Exception ignored) {} }
            }
            JSObject r = new JSObject();
            r.put("photos", out); r.put("picked", uris.size()); r.put("noGps", noGps); r.put("located", located);
            call.resolve(r);
        }).start();
    }
}
