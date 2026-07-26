#!/bin/bash
# Test that old refresh token is invalid (token rotation)
REFRESH_TOKEN="e54914750098916e30edabb48b7bab19"
echo "=== Reusing old (consumed) refresh token ==="
curl -s -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -d "{\"query\":\"mutation { refreshLicenseToken(refreshToken: \\\"$REFRESH_TOKEN\\\") { status errorCode } }\"}"
echo ""
echo ""
echo "=== Using new refresh token ==="
REFRESH_TOKEN2="f5270a5fda9819d665b253e4da02b274"
curl -s -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -d "{\"query\":\"mutation { refreshLicenseToken(refreshToken: \\\"$REFRESH_TOKEN2\\\") { status accessToken refreshToken expiresIn errorCode } }\"}"
echo ""
