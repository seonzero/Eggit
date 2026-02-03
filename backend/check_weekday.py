from datetime import datetime

# 2026년 2월의 요일 확인
for day in range(1, 8):
    dt = datetime(2026, 2, day)
    print(f"2026-02-{day:02d} ({dt.strftime('%A')}): weekday={dt.weekday()}")
