#!/bin/bash
cd "/Volumes/Drive/Freelancer/Asset Management/project"
files=$(grep -rl 'vi.mock("/graphql/apollo-client.graphql"\|vi.mock("/utils/sync.util"' desktop/src/features --include=*.test.ts 2>/dev/null)
for f in $files; do
  perl -pi -e 's#vi\.mock\("/graphql/apollo-client\.graphql"#vi.mock("@shared/graphql/apollo-client.graphql"#g; s#vi\.mock\("/utils/sync\.util"#vi.mock("@shared/utils/sync.util"#g' "$f"
done
echo "remaining mangled:"
grep -rln 'vi.mock("/graphql\|vi.mock("/utils' desktop/src/features --include=*.test.ts | wc -l
