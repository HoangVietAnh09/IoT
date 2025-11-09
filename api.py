import requests
import time

BLYNK_DEVICE_TOKEN = "zkJ4nIiK8qliihAPWURJM20QPseS4JZ8"
VPINS = [0, 1, 2]
INTERVAL = 5

def get_vpin(vpin):
    url = f"https://blynk.cloud/external/api/get?token={BLYNK_DEVICE_TOKEN}&V{vpin}"
    try:
        r = requests.get(url, timeout=5)
        r.raise_for_status()
        print("Response text:", r.text) 
        return r.json()  # Trả về giá trị
    except requests.exceptions.RequestException as e:
        print(f"Lỗi khi lấy V{vpin}: {e}")
        return None

def trigger(vpin,value):
    url = f"https://blynk.cloud/external/api/update?token={BLYNK_DEVICE_TOKEN}&v{vpin}={value}"
    try:
        r = requests.get(url, timeout=5)
        r.raise_for_status()
        print("Response text:", r.text) 
        return r.json()  # Trả về giá trị
    except requests.exceptions.RequestException as e:
        print(f"Lỗi khi lấy V{vpin}: {e}")
        return None
    
if __name__ == "__main__":
    trigger(5,0)
    # while True:
    #     temp = get_vpin(0)
    #     humi = get_vpin(1)
    #     soil = get_vpin(2)
    #     bump = get_vpin(5)  #0 tắt - 1 bật
    #     print(f"Temp: {temp}, Humi: {humi}, Soil: {soil}")
    #     time.sleep(INTERVAL)
