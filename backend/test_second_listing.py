
import requests

token = input("Paste your Consumer access token: ").strip()

url = "http://127.0.0.1:8000/api/energy/requests/"

headers = {
    "Authorization": f"Bearer {token}"
}

response = requests.post(
    url,
    headers=headers,
    json={
        "quantity_kwh": "8.00",
        "max_price": "20.00"
    }
)

print("Status code:", response.status_code)
print("Response:", response.text)
