# 바뀐 쪽을 검색엔진(네이버·빙)에 한 번 알림. python indexnow.py 경로 경로 ... (바뀐 쪽만, 반복 금지)
import sys,json,urllib.request
K='67f049d84e55e244c2f42c0ed685de52'; U=['https://mgcommerce.net/'+p.strip('/')+('/' if p.strip('/') else '') for p in sys.argv[1:]]
for h in ('searchadvisor.naver.com','api.indexnow.org'):
    r=urllib.request.Request(f'https://{h}/indexnow',json.dumps(dict(host='mgcommerce.net',key=K,keyLocation=f'https://mgcommerce.net/{K}.txt',urlList=U)).encode(),{'Content-Type':'application/json; charset=utf-8'})
    try: print(h,urllib.request.urlopen(r,timeout=20).status)
    except Exception as x: print(h,x)
