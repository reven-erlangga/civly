#!/bin/bash
curl -s -X POST http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -d @/home/erlangga/projects/civly-app/scratch/test_token.json
