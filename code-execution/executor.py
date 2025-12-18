from flask import Flask, request, jsonify
import subprocess
import tempfile
import os

app = Flask(__name__)

@app.route("/execute", methods=["POST"])
def execute():
    data = request.get_json(silent=True)
    if not data or "code" not in data:
        return jsonify({"error": "No code provided"}), 400

    code = data["code"]

    with tempfile.TemporaryDirectory() as tmp:
        file_path = os.path.join(tmp, "main.py")

        with open(file_path, "w") as f:
            f.write(code)

        try:
            proc = subprocess.run(
                ["python3", file_path],
                capture_output=True,
                text=True,
                timeout=5
            )

            return jsonify({
                "stdout": proc.stdout,
                "stderr": proc.stderr,
                "exitCode": proc.returncode
            })

        except subprocess.TimeoutExpired:
            return jsonify({
                "error": "Execution timed out"
            }), 408


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080)