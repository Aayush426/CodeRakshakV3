import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / '.env')

DATABASE_URL = os.environ.get('DATABASE_URL')
WORKSPACES_DIR = os.environ.get('WORKSPACES_DIR', str(ROOT_DIR / 'workspaces'))
CORS_ORIGINS = os.environ.get('CORS_ORIGINS', '*').split(',')
