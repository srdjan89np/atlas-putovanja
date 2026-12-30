package rs.atlasputovanja.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.util.Calendar;

// Mali widget 2×2: broj posećenih država, deo sveta i sledeće putovanje (ili lista želja).
// Podatke upisuje aplikacija u Capacitor Preferences ("CapacitorStorage" / "atlas-widget").
public class AtlasWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        RemoteViews v = build(ctx);
        for (int id : ids) mgr.updateAppWidget(id, v);
    }

    public static void refresh(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, AtlasWidget.class));
            if (ids != null && ids.length > 0) mgr.updateAppWidget(ids, build(ctx));
        } catch (Exception e) { /* widget nije postavljen */ }
        AtlasWidgetWide.refresh(ctx);
    }

    static String srPl(int n, String one, String few, String many) {
        int a = Math.abs(n) % 100, b = a % 10;
        if (a >= 11 && a <= 14) return many;
        if (b == 1) return one;
        if (b >= 2 && b <= 4) return few;
        return many;
    }

    static int daysTo(String iso) {
        try {
            String[] p = iso.split("-");
            Calendar t = Calendar.getInstance();
            t.set(Integer.parseInt(p[0]), Integer.parseInt(p[1]) - 1, Integer.parseInt(p[2]), 12, 0, 0);
            Calendar now = Calendar.getInstance();
            now.set(Calendar.HOUR_OF_DAY, 12); now.set(Calendar.MINUTE, 0); now.set(Calendar.SECOND, 0);
            return Math.round((t.getTimeInMillis() - now.getTimeInMillis()) / 86400000f);
        } catch (Exception e) { return -1; }
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.atlas_widget);
        JSONObject o = null;
        try {
            String s = ctx.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("atlas-widget", null);
            if (s != null) o = new JSONObject(s);
        } catch (Exception e) { o = null; }
        boolean en = o != null ? "en".equals(o.optString("lang")) : !java.util.Locale.getDefault().getLanguage().matches("sr|hr|bs|sh|me");
        int been = o != null ? o.optInt("been", 0) : 0;
        int total = o != null ? o.optInt("total", 197) : 197;
        int want = o != null ? o.optInt("want", 0) : 0;
        int pct = total > 0 ? Math.round(been * 100f / total) : 0;

        v.setTextViewText(R.id.w_num, String.valueOf(been));
        v.setTextViewText(R.id.w_lbl, en ? (been == 1 ? "country" : "countries") : srPl(been, "država", "države", "država"));
        v.setTextViewText(R.id.w_pct, en ? pct + "% of the world" : pct + "% sveta");
        v.setProgressBar(R.id.w_ring, 1000, been > 0 ? Math.max(15, Math.round(been * 1000f / total)) : 0, false);

        String line;
        String nextName = o != null ? o.optString("nextName", "") : "";
        int d = (o != null && !o.optString("nextDate", "").isEmpty()) ? daysTo(o.optString("nextDate")) : -1;
        if (!nextName.isEmpty() && d >= 0) {
            if (d == 0) line = (en ? "Today: " : "Danas: ") + nextName;
            else if (d == 1) line = (en ? "Tomorrow: " : "Sutra: ") + nextName;
            else line = "✈ " + nextName + " · " + (en ? d + " days" : d + " " + srPl(d, "dan", "dana", "dana"));
        } else if (want > 0) {
            line = "♥ " + want + (en ? " on wish list" : " na listi želja");
        } else if (been == 0) {
            line = en ? "Add your first country" : "Dodaj prvu državu";
        } else {
            line = en ? "Where to next?" : "Gde dalje?";
        }
        v.setTextViewText(R.id.w_line, line);

        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (open != null) {
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.w_root, pi);
        }
        return v;
    }
}
