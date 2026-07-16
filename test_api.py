import urllib.request
import json
import urllib.error

url = "https://capi.aerolink.lat/v1/messages"
headers = {
    "x-api-key": "aero_live_86eGNx7hF-IrLXm6wHRHF4HtVuK1fzFzywMQFfkUoxA",
    "anthropic-version": "2023-06-01",
    "content-type": "application/json",
    "User-Agent": "claude-code/0.2.29"
}
data = {
    "model": "claude-opus-4-8",
    "max_tokens": 1024,
    "messages": [
        {"role": "user", "content": "What is 2+2? Reply with just the number."}
    ]
}

req = urllib.request.Request(url, data=json.dumps(data).encode("utf-8"), headers=headers)
try:
    with urllib.request.urlopen(req) as response:
        print("Success! Status Code:", response.getcode())
        print(json.dumps(json.loads(response.read().decode("utf-8")), indent=2))
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    print(e.read().decode("utf-8"))
except Exception as e:
    print(f"Error: {e}")
