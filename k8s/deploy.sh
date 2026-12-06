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

# nginx 配置（禁止缓存响应头）
kubectl apply -f "$DIR/nginx-config.yaml"

kubectl apply -f "$DIR/deployment.yaml" -f "$DIR/service.yaml" -f "$DIR/ingress.yaml"

# ConfigMap 内容变化不会自动重启 Pod，强制滚动一次确保立即加载新内容
kubectl -n birthday rollout restart deploy/birthday-card
kubectl -n birthday rollout status deploy/birthday-card --timeout=120s
echo "OK -> https://token-develop.com/melody-birthday/"
