from pathlib import Path
from dotenv import load_dotenv
import os

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / '.env')

DEFAULT_DB_PATH = BASE_DIR / 'tutorinah.db'
DEFAULT_DATABASE_URL = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
DATABASE_URL = os.getenv('DATABASE_URL', DEFAULT_DATABASE_URL)

if DATABASE_URL.startswith('sqlite:///') and not DATABASE_URL.startswith('sqlite:////'):
    sqlite_path = DATABASE_URL[len('sqlite:///'):]
    if sqlite_path.startswith('./'):
        sqlite_path = sqlite_path[2:]
    DATABASE_URL = f"sqlite:///{(BASE_DIR / sqlite_path).as_posix()}"
SECRET_KEY = os.getenv('SECRET_KEY', 'replace-with-a-secure-random-string')
ALGORITHM = os.getenv('ALGORITHM', 'HS256')
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv('ACCESS_TOKEN_EXPIRE_MINUTES', '60'))
GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID', '')
ADMIN_EMAIL = os.getenv('ADMIN_EMAIL', '')
