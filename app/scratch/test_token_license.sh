#!/bin/bash
curl -s -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -H "X-Machine-UUID: test-machine-uuid" \
  -H "X-Motherboard-UUID: test-motherboard-uuid" \
  -H "X-CPU-ID: test-cpu-id" \
  -H "X-System-UUID: test-system-uuid" \
  -H "X-Disk-Serial: test-disk-serial" \
  -H "X-MAC-Address: test-mac-address" \
  -d '{"query":"mutation { tokenLicense(code: \"9C4989F11D2E4BBA\") { status accessToken refreshToken expiresIn errorCode } }"}'
echo ""
