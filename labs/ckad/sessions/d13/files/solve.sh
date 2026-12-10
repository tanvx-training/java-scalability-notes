# d13 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (ckad-front, ckad-back và Service api hỏng đã có).
# Chạy lại được, kể cả trên chính đầu ra của nó:
#   1. Service api: endpoints rỗng → so selector với nhãn Pod, sửa selector và targetPort (patch kiểu json), kiểm endpoints;
#   2. Ingress shop-front (ckad-front, `/` → front:8080) và shop-api (ckad-back, `/api` → api:8080), cùng host
#      shop.ckad.local; curl qua NodePort 30080 của ingress-nginx;
#   3. NetworkPolicy default-deny, api-from-front (ckad-back) và front-egress (ckad-front); thử từ Pod front;
#   4. API_FQDN từ nslookup trong Pod front, ghi ~/drills/d13/answers.env.
# Không đụng namespace ckad, shop, ingress-nginx hay kube-system. Mọi lệnh có timeout; vòng chờ theo đồng hồ.
set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/drills/d13 ~/ckad/d13
cd ~/ckad/d13
# curl có thử lại tới 15 giây (ingress-nginx cần vài giây để nạp Ingress mới); in thân phản hồi cuối.
retry() {
  local out end=$((SECONDS + 15))
  until out=$("$@" 2>&1) && [ -n "$out" ] && ! echo "$out" | grep -q '<html>'; do
    [ "$SECONDS" -lt "$end" ] || { echo "$out" >&2; return 1; }
    sleep 1
  done
  echo "$out"
}

echo "== 1. Service api"
k -n ckad-back get endpointslices -l kubernetes.io/service-name=api
k -n ckad-back get svc api -o jsonpath='{.spec.selector}{" "}{.spec.ports[0].targetPort}{"\n"}'
k -n ckad-back get pod --show-labels
k -n ckad-back patch svc api --type json -p '[{"op":"replace","path":"/spec/selector","value":{"app":"api"}},{"op":"replace","path":"/spec/ports/0/targetPort","value":8080}]'
end=$((SECONDS + 30))
until [ "$(k -n ckad-back get endpointslices -l kubernetes.io/service-name=api -o jsonpath='{range .items[*].endpoints[*]}{.addresses[0]}{"\n"}{end}' | grep -c .)" -eq 2 ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "d13: endpoints của api chưa đủ 2 sau 30 giây" >&2; exit 1; }
  sleep 1
done
k -n ckad-back get endpointslices -l kubernetes.io/service-name=api

echo "== 2. Ingress"
cat > ingress.yaml <<'EOF'
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-front
  namespace: ckad-front
spec:
  ingressClassName: nginx
  rules:
  - host: shop.ckad.local
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: front
            port:
              number: 8080
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-api
  namespace: ckad-back
spec:
  ingressClassName: nginx
  rules:
  - host: shop.ckad.local
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: api
            port:
              number: 8080
EOF
k apply -f ingress.yaml
W1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type=="InternalIP")].address}')
retry curl -sS --max-time 3 -H 'Host: shop.ckad.local' "http://$W1:30080/"; echo
retry curl -sS --max-time 3 -H 'Host: shop.ckad.local' "http://$W1:30080/api"; echo

echo "== 3. NetworkPolicy"
cat > netpol.yaml <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
  namespace: ckad-back
spec:
  podSelector: {}
  policyTypes:
  - Ingress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-from-front
  namespace: ckad-back
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes:
  - Ingress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ckad-front
      podSelector:
        matchLabels:
          app: front
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ingress-nginx
    ports:
    - protocol: TCP
      port: 8080
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: front-egress
  namespace: ckad-front
spec:
  podSelector:
    matchLabels:
      app: front
  policyTypes:
  - Egress
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
    ports:
    - protocol: UDP
      port: 53
    - protocol: TCP
      port: 53
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ckad-back
      podSelector:
        matchLabels:
          app: api
    ports:
    - protocol: TCP
      port: 8080
EOF
k apply -f netpol.yaml
k get networkpolicy -n ckad-back
k get networkpolicy -n ckad-front
# Calico cần vài giây để áp policy mới: đường được phép thử lại; đường bị chặn hết giờ 3 giây.
ex() { k -n ckad-front exec deploy/front -- "$@"; }
retry ex curl -sS --max-time 3 http://api.ckad-back:8080/; echo
DB=$(k -n ckad-back get pod -l app=db -o jsonpath='{.items[0].status.podIP}')
sleep 3
ex curl -sS --max-time 3 "http://$DB:8080/" && { echo "d13: front vẫn tới được db" >&2; exit 1; } || echo "front → db: bị chặn (như đề)"
ex curl -sS --max-time 3 http://1.1.1.1/ >/dev/null && { echo "d13: front vẫn ra được ngoài" >&2; exit 1; } || echo "front → 1.1.1.1: bị chặn (như đề)"

echo "== 4. API_FQDN"
fqdn=$(ex nslookup api.ckad-back | sed -n 's/^Name:[[:space:]]*//p' | head -n1)
[ -n "$fqdn" ] || { echo "d13: nslookup trong front không trả tên" >&2; exit 1; }
printf 'API_FQDN=%s\n' "$fqdn" > ~/drills/d13/answers.env
cat ~/drills/d13/answers.env
