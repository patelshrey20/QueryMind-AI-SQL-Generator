import requests

url = "http://127.0.0.1:5000/api/query"

data = {
    "query": "SELECT * FROM students WHERE marks > 80"
}

response = requests.post(url, json=data)

print(response.json())