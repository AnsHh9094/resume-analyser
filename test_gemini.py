import urllib.request
import json
import urllib.error

url = "https://capi.aerolink.lat/v1/chat/completions"
headers = {
    "accept": "application/json",
    "content-type": "application/json",
    "authorization": "Bearer aero_live_86eGNx7hF-IrLXm6wHRHF4HtVuK1fzFzywMQFfkUoxA",
}

data = {
    "model": "gemini-1.5-pro",
    "messages": [
        {"role": "user", "content": "hi"}
    ]
}

req = urllib.request.Request(url, data=json.dumps(data).encode("utf-8"), headers=headers)
try:
    with urllib.request.urlopen(req) as response:
        print("Success! Status Code:", response.getcode())
        print(response.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    print("Response body:")
    print(e.read().decode("utf-8"))
except Exception as e:
    print(f"Error: {e}")
