#!/usr/bin/env bash
set -o errexit

echo "=== Installing Python backend dependencies ==="
pip install --upgrade pip
pip install -r requirements-render.txt

echo "=== Building React + Vite frontend ==="
cd frontend
npm ci --no-audit --no-fund
npm run build
cd ..

echo "=== SmartSolar build complete ==="
