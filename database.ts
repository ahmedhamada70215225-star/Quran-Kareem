import * as SQLite from "expo-sqlite";
import { Ayah, Bookmark, LastRead, SurahMeta } from "../types";

const db = SQLite.openDatabaseSync("quran_offline.db");

/** ينشئ الجداول إن لم تكن موجودة (يُستدعى مرة واحدة عند إقلاع التطبيق) */
export function initDatabase() {
  db.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS surahs (
      number INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      englishName TEXT NOT NULL,
      englishNameTranslation TEXT NOT NULL,
      numberOfAyahs INTEGER NOT NULL,
      revelationType TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ayahs (
      globalNumber INTEGER PRIMARY KEY,
      surahNumber INTEGER NOT NULL,
      numberInSurah INTEGER NOT NULL,
      text TEXT NOT NULL,
      juz INTEGER NOT NULL,
      page INTEGER NOT NULL,
      sajda INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_ayahs_surah ON ayahs(surahNumber);

    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      surahNumber INTEGER NOT NULL,
      ayahNumberInSurah INTEGER NOT NULL,
      ayahGlobalNumber INTEGER NOT NULL,
      note TEXT,
      createdAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS last_read (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      surahNumber INTEGER NOT NULL,
      ayahNumberInSurah INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

/** هل تم تنزيل نص القرآن كاملاً وتخزينه محليًا؟ */
export function isTextSeeded(): boolean {
  const row = db.getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key = 'text_seeded'"
  );
  return row?.value === "true";
}

export function markTextSeeded() {
  db.runSync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES ('text_seeded', 'true')"
  );
}

export function saveSurahList(surahs: SurahMeta[]) {
  db.withTransactionSync(() => {
    for (const s of surahs) {
      db.runSync(
        `INSERT OR REPLACE INTO surahs
         (number, name, englishName, englishNameTranslation, numberOfAyahs, revelationType)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [s.number, s.name, s.englishName, s.englishNameTranslation, s.numberOfAyahs, s.revelationType]
      );
    }
  });
}

export function getSurahList(): SurahMeta[] {
  return db.getAllSync<SurahMeta>("SELECT * FROM surahs ORDER BY number ASC");
}

export function saveAyahs(ayahs: Ayah[]) {
  db.withTransactionSync(() => {
    for (const a of ayahs) {
      db.runSync(
        `INSERT OR REPLACE INTO ayahs
         (globalNumber, surahNumber, numberInSurah, text, juz, page, sajda)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [a.number, a.surahNumber, a.numberInSurah, a.text, a.juz, a.page, a.sajda ? 1 : 0]
      );
    }
  });
}

export function getAyahsForSurah(surahNumber: number): Ayah[] {
  const rows = db.getAllSync<any>(
    "SELECT * FROM ayahs WHERE surahNumber = ? ORDER BY numberInSurah ASC",
    [surahNumber]
  );
  return rows.map((r) => ({
    number: r.globalNumber,
    numberInSurah: r.numberInSurah,
    surahNumber: r.surahNumber,
    text: r.text,
    juz: r.juz,
    page: r.page,
    sajda: !!r.sajda,
  }));
}

/** بحث نصي بسيط عن كلمة/عبارة داخل القرآن كاملاً (يعمل بدون نت لأنه محلي) */
export function searchAyahs(query: string): Ayah[] {
  const rows = db.getAllSync<any>(
    "SELECT * FROM ayahs WHERE text LIKE ? ORDER BY globalNumber ASC LIMIT 200",
    [`%${query}%`]
  );
  return rows.map((r) => ({
    number: r.globalNumber,
    numberInSurah: r.numberInSurah,
    surahNumber: r.surahNumber,
    text: r.text,
    juz: r.juz,
    page: r.page,
    sajda: !!r.sajda,
  }));
}

export function addBookmark(b: Bookmark) {
  db.runSync(
    `INSERT OR REPLACE INTO bookmarks
     (id, surahNumber, ayahNumberInSurah, ayahGlobalNumber, note, createdAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [b.id, b.surahNumber, b.ayahNumberInSurah, b.ayahGlobalNumber, b.note ?? null, b.createdAt]
  );
}

export function removeBookmark(id: string) {
  db.runSync("DELETE FROM bookmarks WHERE id = ?", [id]);
}

export function getBookmarks(): Bookmark[] {
  return db.getAllSync<Bookmark>(
    "SELECT * FROM bookmarks ORDER BY createdAt DESC"
  );
}

export function setLastRead(lr: LastRead) {
  db.runSync(
    `INSERT OR REPLACE INTO last_read (id, surahNumber, ayahNumberInSurah, updatedAt)
     VALUES (1, ?, ?, ?)`,
    [lr.surahNumber, lr.ayahNumberInSurah, lr.updatedAt]
  );
}

export function getLastRead(): LastRead | null {
  return db.getFirstSync<LastRead>("SELECT * FROM last_read WHERE id = 1");
}
