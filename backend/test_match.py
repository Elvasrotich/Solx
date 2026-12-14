
import requests

token = input("Paste your Consumer access token: ").strip()

url = "http://127.0.0.1:8000/api/energy/requests/1/match/"

headers = {
    "Authorization": f"Bearer {token}"
}

response = requests.post(
    url,
    headers=headers
)

print("Status code:", response.status_code)
print("Response:", response.text)
