import subprocess
import os

env = os.environ.copy()
if "ANTHROPIC_AUTH_TOKEN" in env:
    del env["ANTHROPIC_AUTH_TOKEN"]
env["ANTHROPIC_BASE_URL"] = "https://capi.aerolink.lat/"
env["ANTHROPIC_API_KEY"] = "aero_live_86eGNx7hF-IrLXm6wHRHF4HtVuK1fzFzywMQFfkUoxA"
env["ANTHROPIC_MODEL"] = "claude-opus-4-8"

try:
    print("Running claude -p 'Hello' with telemetry bypass...")
    # Send multiple newlines/n just in case it prompts
    result = subprocess.run(["claude", "-p", "Hello"], env=env, input="n\nn\nn\n", text=True, capture_output=True, timeout=15, shell=True)
    print("STDOUT:", result.stdout)
    print("STDERR:", result.stderr)
    print("Return code:", result.returncode)
except subprocess.TimeoutExpired as e:
    print("Command timed out! STDOUT:", e.stdout)
    print("STDERR:", e.stderr)
except Exception as e:
    print("Error:", str(e))
