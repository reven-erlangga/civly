#!/bin/bash
REFRESH_TOKEN="e54914750098916e30edabb48b7bab19"
curl -s -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -d "{\"query\":\"mutation { refreshLicenseToken(refreshToken: \\\"$REFRESH_TOKEN\\\") { status accessToken refreshToken expiresIn errorCode } }\"}"
echo ""
