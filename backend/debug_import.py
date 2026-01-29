import sys
import os

# Add the parent directory to sys.path to allow importing 'app'
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), ".")))

try:
    from app.main import app
    print("FastAPI app imported successfully.")
except Exception as e:
    import traceback
    traceback.print_exc()
