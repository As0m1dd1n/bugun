import os
import sys
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="bugun-test-"))
os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL") or f"sqlite:///{_tmp / 'test.db'}"
os.environ["UPLOAD_DIR"] = str(_tmp / "uploads")
os.environ["DEV_MODE"] = "true"
os.environ["BOT_TOKEN"] = ""
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
