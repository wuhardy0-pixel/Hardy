"""Second copy of everything (owner's request, 2026-12-24).

Every hour (launchd job com.hardywu.copy) this makes ONE separate database,
~/HardyWu-Copy/everything_copy.db, holding:
  - every table of the main database (books, orders, accounts, decisions, news, market ...), and
  - every other file in corporate/data (visit list, game rooms, receipt pictures, BookKeep backups)
    in a table called `files` (path, modified, size, content).
It is written to a temporary file first and swapped in only when complete, so a crash
never leaves a half copy. It only reads the main data; it never changes it.

Restore a file:   sqlite3 everything_copy.db "SELECT writefile('activity.json', content) FROM files WHERE path='activity.json'"
Restore the main database: stop the server, copy everything_copy.db over data/bookkeep_v13.db
(the extra `files` and `copy_info` tables are harmless there), start the server.
"""
import os, sqlite3, datetime, pathlib, sys

DATA = pathlib.Path(os.environ.get("BOOKKEEP_DATA_DIR") or pathlib.Path(__file__).resolve().parent / "data")
MAIN = DATA / "bookkeep_v13.db"
OUT_DIR = pathlib.Path(os.environ.get("HARDY_COPY_DIR") or pathlib.Path.home() / "HardyWu-Copy")
OUT = OUT_DIR / "everything_copy.db"


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    tmp = OUT.with_suffix(".tmp")
    tmp.unlink(missing_ok=True)
    src = sqlite3.connect(f"file:{MAIN}?mode=ro", uri=True, timeout=60)
    dst = sqlite3.connect(tmp)
    src.backup(dst)                      # safe while the site keeps writing
    src.close()
    dst.execute("CREATE TABLE IF NOT EXISTS files(path TEXT PRIMARY KEY, modified TEXT, size INTEGER, content BLOB)")
    n = 0
    for p in sorted(DATA.rglob("*")):
        if not p.is_file() or p == MAIN or p.name.startswith(MAIN.name) or p.suffix == ".tmp":
            continue
        st = p.stat()
        dst.execute("INSERT OR REPLACE INTO files VALUES(?,?,?,?)",
                    (str(p.relative_to(DATA)), datetime.datetime.fromtimestamp(st.st_mtime).isoformat(timespec="seconds"),
                     st.st_size, p.read_bytes()))
        n += 1
    dst.execute("CREATE TABLE IF NOT EXISTS copy_info(made_at TEXT, tables INTEGER, files INTEGER)")
    tables = dst.execute("SELECT count(*) FROM sqlite_master WHERE type='table'").fetchone()[0]
    dst.execute("DELETE FROM copy_info")
    dst.execute("INSERT INTO copy_info VALUES(?,?,?)", (datetime.datetime.now().isoformat(timespec="seconds"), tables, n))
    dst.commit()
    ok = dst.execute("PRAGMA quick_check").fetchone()[0]
    dst.close()
    if ok != "ok":
        tmp.unlink(missing_ok=True)
        sys.exit(f"copy failed its check: {ok}")
    os.replace(tmp, OUT)
    print(f"{datetime.datetime.now():%Y-%m-%d %H:%M} copied {tables} tables and {n} files to {OUT}")
    to_cloud()


CLOUD = os.environ.get("HARDY_COPY_BUCKET", "gs://hardywu-copy-370da9")   # private bucket, project hardywu-site-758a
GCLOUD = "/opt/homebrew/share/google-cloud-sdk/bin/gcloud"


def to_cloud():
    """Once a day: the copy, zipped, goes to Google Cloud as latest.db.gz and daily/<date>.db.gz
    (the bucket deletes daily copies after 30 days). A failed upload is retried next hour."""
    import gzip, shutil, subprocess
    if not CLOUD: return
    today = datetime.date.today().isoformat()
    mark = OUT_DIR / "cloud_done.txt"
    if mark.exists() and mark.read_text().strip() == today: return
    gz = OUT_DIR / "everything_copy.db.gz"
    with open(OUT, "rb") as a, gzip.open(gz, "wb", 6) as b: shutil.copyfileobj(a, b)
    try:
        for name in (f"daily/{today}.db.gz", "latest.db.gz"):
            subprocess.run([GCLOUD, "storage", "cp", "--quiet", str(gz), f"{CLOUD}/{name}"], check=True, timeout=1800,
                           env={**os.environ, "PATH": "/opt/homebrew/bin:/usr/bin:/bin"})
        mark.write_text(today)
        print(f"  uploaded to {CLOUD} ({gz.stat().st_size // 1_000_000} MB)")
    except Exception as e:                                               # noqa: BLE001
        print(f"  cloud upload failed, will retry next hour: {e}")
    finally:
        gz.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
