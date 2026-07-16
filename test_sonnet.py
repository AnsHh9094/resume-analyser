import urllib.request
import json
import urllib.error

url = "https://capi.aerolink.lat/v1/messages"
headers = {
    "accept": "application/json",
    "content-type": "application/json",
    "user-agent": "claude-cli/2.1.195 (external, sdk-cli)",
    "x-claude-code-session-id": "8175c1ec-5849-4cf7-8f13-46db39625977",
    "x-stainless-arch": "x64",
    "x-stainless-lang": "js",
    "x-stainless-os": "Windows",
    "x-stainless-package-version": "0.94.0",
    "x-stainless-runtime": "node",
    "x-stainless-runtime-version": "v26.3.0",
    "anthropic-beta": "claude-code-20250219,interleaved-thinking-2025-05-14,thinking-token-count-2026-05-13,context-management-2025-06-27,prompt-caching-scope-2026-01-05,mid-conversation-system-2026-04-07,advisor-tool-2026-03-01,effort-2025-11-24",
    "anthropic-dangerous-direct-browser-access": "true",
    "anthropic-version": "2023-06-01",
    "x-api-key": "aero_live_86eGNx7hF-IrLXm6wHRHF4HtVuK1fzFzywMQFfkUoxA",
    "x-app": "cli"
}

data = {
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 1024,
    "messages": [
        {"role": "user", "content": [{"type": "text", "text": "hi"}]}
    ],
    "system": [{"type": "text", "text": "You are Claude."}],
    "stream": True
}

req = urllib.request.Request(url, data=json.dumps(data).encode("utf-8"), headers=headers)
try:
    with urllib.request.urlopen(req) as response:
        print("Success! Status Code:", response.getcode())
        print("Headers:", response.headers)
        print(response.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    print("Response body:")
    print(e.read().decode("utf-8"))
except Exception as e:
    print(f"Error: {e}")
