# from sqlalchemy import create_engine
# from sqlalchemy.orm import sessionmaker, declarative_base
# import os
# from dotenv import load_dotenv
# from .config import settings

# DATABASE_URL = settings.DATABASE_URL
# # load_dotenv()

# # SQLite needs this extra argument; Postgres does not.
# connect_args = {}
# if DATABASE_URL.startswith("sqlite"):
#     connect_args = {"check_same_thread": False}

# engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args=connect_args)
# SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
# Base = declarative_base()
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from pathlib import Path
from typing import Final
from .config import settings

def _normalize_sqlite_url(url: str) -> str:
    # Ensure sqlite uses an absolute path so different working dirs don't create new files
    if not url or not url.startswith("sqlite"):
        return url
    # Remove scheme and leading slashes to get the raw path
    raw = url.replace("sqlite:///", "", 1).replace("sqlite://", "", 1)
    p = Path(raw)
    if not p.is_absolute():
        # Resolve relative path from the backend package root (this file is app/db.py)
        backend_root = Path(__file__).resolve().parent.parent  # .../backend/app
        p = (backend_root / raw).resolve()
    return f"sqlite:///{p.as_posix()}"

# 1) Read from settings; if empty, use a local file under /backend/data/
DEFAULT_SQLITE: Final[str] = "sqlite:///data/smart_study.db"
configured = settings.DATABASE_URL or DEFAULT_SQLITE

# 2) Normalize if sqlite so we always hit the same file
DATABASE_URL = _normalize_sqlite_url(configured)

# 3) SQLite needs this; Postgres/MySQL do not
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


