#!/bin/bash
curl -s -X POST http://localhost:8080/graphql -H "Content-Type: application/json" -d '{"query":"mutation { generateLicenseKey(input: { pcName: \"Token-PC\", licenseeName: \"Token User\", notes: \"test\" }) { id code status } }"}'
echo ""
