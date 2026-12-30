package rs.atlasputovanja.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.io.File;

// Widget 4×2: mala mapa sveta sa posećenim državama, broj država i odbrojavanje do sledećeg putovanja.
// Sliku mape (files/widget/map.png) i podatke ("atlas-widget") upisuje aplikacija.
public class AtlasWidgetWide extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        RemoteViews v = build(ctx);
        for (int id : ids) mgr.updateAppWidget(id, v);
    }

    public static void refresh(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, AtlasWidgetWide.class));
            if (ids != null && ids.length > 0) mgr.updateAppWidget(ids, build(ctx));
        } catch (Exception e) { /* widget nije postavljen */ }
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.atlas_widget_wide);
        JSONObject o = null;
        try {
            String s = ctx.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("atlas-widget", null);
            if (s != null) o = new JSONObject(s);
        } catch (Exception e) { o = null; }
        boolean en = o != null ? "en".equals(o.optString("lang")) : !java.util.Locale.getDefault().getLanguage().matches("sr|hr|bs|sh|me");
        int been = o != null ? o.optInt("been", 0) : 0;
        int total = o != null ? o.optInt("total", 197) : 197;
        int pct = total > 0 ? Math.round(been * 100f / total) : 0;
        v.setTextViewText(R.id.ww_num, String.valueOf(been));
        String lbl = en ? (been == 1 ? "country" : "countries") : AtlasWidget.srPl(been, "država", "države", "država");
        v.setTextViewText(R.id.ww_lbl, lbl + " · " + pct + (en ? "% of the world" : "% sveta"));

        String nextName = o != null ? o.optString("nextName", "") : "";
        int d = (o != null && !o.optString("nextDate", "").isEmpty()) ? AtlasWidget.daysTo(o.optString("nextDate")) : -1;
        String line;
        if (!nextName.isEmpty() && d >= 0) {
            if (d == 0) line = (en ? "Today: " : "Danas: ") + nextName;
            else if (d == 1) line = (en ? "Tomorrow: " : "Sutra: ") + nextName;
            else line = "✈ " + nextName + " · " + (en ? d + " days" : d + " " + AtlasWidget.srPl(d, "dan", "dana", "dana"));
        } else {
            int want = o != null ? o.optInt("want", 0) : 0;
            line = want > 0 ? "♥ " + want + (en ? " on wish list" : " na listi želja") : (en ? "Where to next?" : "Gde dalje?");
        }
        v.setTextViewText(R.id.ww_line, line);

        try {
            File f = new File(ctx.getFilesDir(), "widget/map.png");
            if (f.exists()) {
                Bitmap b = BitmapFactory.decodeFile(f.getAbsolutePath());
                if (b != null) v.setImageViewBitmap(R.id.ww_map, b);
            }
        } catch (Exception e) { /* bez slike mape */ }

        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (open != null) {
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(ctx, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.ww_root, pi);
        }
        return v;
    }
}
