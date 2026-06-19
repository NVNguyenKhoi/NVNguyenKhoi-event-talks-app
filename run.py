import os
import sys

def main():
    print("Initializing BigQuery Release Notes app...")
    os.environ["FLASK_APP"] = "app.py"
    os.environ["FLASK_DEBUG"] = "1"
    
    # Verify app.py exists
    if not os.path.exists("app.py"):
        print("Error: app.py not found in current directory.", file=sys.stderr)
        sys.exit(1)
        
    try:
        from app import app
        print("Flask app loaded successfully.")
        print("Starting server at http://127.0.0.1:5000/")
        app.run(host="127.0.0.1", port=5000, debug=True)
    except ImportError as e:
        print(f"Error importing Flask app: {e}", file=sys.stderr)
        print("Please run: pip install -r requirements.txt", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
