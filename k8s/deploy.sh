#!/usr/bin/env bash
# 部署/更新生日邀请函到 Kubernetes。
# index.html 保持为单一事实来源：ConfigMap 每次从仓库根目录的 index.html 生成。
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$DIR")"

kubectl create namespace birthday --dry-run=client -o yaml | kubectl apply -f -

kubectl -n birthday create configmap birthday-card \
  --from-file=index.html="$ROOT/index.html" \
  --dry-run=client -o yaml | kubectl apply -f -

kubectl apply -f "$DIR/deployment.yaml" -f "$DIR/service.yaml" -f "$DIR/ingress.yaml"

kubectl -n birthday rollout status deploy/birthday-card --timeout=120s
echo "OK -> https://token-develop.com/melody-birthday/"
