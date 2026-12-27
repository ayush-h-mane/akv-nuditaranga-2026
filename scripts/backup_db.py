#!/usr/bin/env python3
"""
Automated Database Backup Utility for AKV Nuditaranga.
Supports both PostgreSQL (via pg_dump) and SQLite (via online sqlite3 backup API),
compressing output to gzip and pruning backups older than --retain-days.
"""

import argparse
import datetime
import gzip
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys


def backup_sqlite(db_path: Path, out_file: Path) -> None:
    if not db_path.exists():
        raise FileNotFoundError(f"SQLite database not found: {db_path}")
    tmp_copy = out_file.with_suffix(".sqlite")
    with sqlite3.connect(str(db_path)) as src, sqlite3.connect(str(tmp_copy)) as dst:
        src.backup(dst)
    with open(tmp_copy, "rb") as f_in, gzip.open(out_file, "wb") as f_out:
        shutil.copyfileobj(f_in, f_out)
    tmp_copy.unlink(missing_ok=True)


def backup_postgres(pg_url: str, out_file: Path) -> None:
    cmd = ["pg_dump", pg_url]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    with gzip.open(out_file, "wb") as f_out:
        f_out.write(proc.stdout)


def prune_old_backups(backup_dir: Path, retain_days: int) -> int:
    cutoff = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=retain_days)
    removed = 0
    for f in backup_dir.glob("akv_backup_*.gz"):
        mtime = datetime.datetime.fromtimestamp(f.stat().st_mtime, tz=datetime.timezone.utc)
        if mtime < cutoff:
            f.unlink(missing_ok=True)
            removed += 1
    return removed


def main() -> int:
    parser = argparse.ArgumentParser(description="AKV Database Backup")
    parser.add_argument("--db-url", default=os.getenv("DATABASE_URL", "sqlite:///./akv_fest.db"))
    parser.add_argument("--out-dir", default="backups")
    parser.add_argument("--retain-days", type=int, default=14)
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d_%H%M%S")

    if args.db_url.startswith("sqlite:///"):
        sqlite_path = Path(args.db_url.replace("sqlite:///", "", 1))
        out_file = out_dir / f"akv_backup_{stamp}.sqlite.gz"
        backup_sqlite(sqlite_path, out_file)
    elif args.db_url.startswith("postgres"):
        out_file = out_dir / f"akv_backup_{stamp}.sql.gz"
        backup_postgres(args.db_url, out_file)
    else:
        print(f"Unsupported DATABASE_URL scheme: {args.db_url}", file=sys.stderr)
        return 1

    pruned = prune_old_backups(out_dir, args.retain_days)
    print(f"Backup created: {out_file} ({out_file.stat().st_size} bytes), pruned {pruned} old backups.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
