#!/bin/bash
set -euo pipefail
root=/srv/clinicflow-uat/app
node=/opt/clinicflow-uat/node/bin/node
read -r release < "$root/current"
[[ "$release" =~ ^/srv/clinicflow-uat/app/releases/[1-9][0-9]*-[a-f0-9]{40}$ ]]
cd -- "$release"
[[ "$("$node" -p 'process.versions.node')" == "$("$node" -p 'require("./package.json").engines.node')" ]]
exec "$node" --max-old-space-size=512 scripts/web/uat.mjs
