package com.elrfaay.quotes;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

/** Gives the camera app a place to write a photo (cache/cam/NAME) without needing the support library's FileProvider. */
public class PhotoProvider extends ContentProvider {
    static final String AUTH = "com.elrfaay.quotes.photos";

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || name.contains("/") || name.contains("..")) throw new FileNotFoundException();
        File dir = new File(getContext().getCacheDir(), "cam");
        dir.mkdirs();
        int m;
        if (mode.contains("w")) m = ParcelFileDescriptor.MODE_WRITE_ONLY | ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE;
        else m = ParcelFileDescriptor.MODE_READ_ONLY;
        if (mode.contains("r") && mode.contains("w")) m = ParcelFileDescriptor.MODE_READ_WRITE | ParcelFileDescriptor.MODE_CREATE;
        return ParcelFileDescriptor.open(new File(dir, name), m);
    }

    @Override public String getType(Uri uri) { String n = String.valueOf(uri.getLastPathSegment()).toLowerCase(); return n.endsWith(".pdf") ? "application/pdf" : n.endsWith(".apk") ? "application/vnd.android.package-archive" : n.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : n.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "image/jpeg"; }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        String n = u.getLastPathSegment(); if (n == null) return null;
        File f = new File(new File(getContext().getCacheDir(), "cam"), n);
        android.database.MatrixCursor c = new android.database.MatrixCursor(new String[]{"_display_name", "_size"});
        c.addRow(new Object[]{n, f.length()});
        return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
