#!/bin/bash
# Test GraphQL
curl -s -X POST http://localhost:8080/graphql -H "Content-Type: application/json" -d '{"query":"{__typename}"}'
echo ""
echo "---"
curl -s -X POST http://localhost:8081/graphql -H "Content-Type: application/json" -d '{"query":"{__typename}"}'
echo ""
