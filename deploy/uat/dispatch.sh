#!/bin/bash
# Fixed, root-owned entrypoint. Never parse the artifact as root.
set -euo pipefail
[[ $# == 0 && "$SSH_ORIGINAL_COMMAND" =~ ^install\ [a-f0-9]{40}\ [a-f0-9]{64}\ [1-9][0-9]{0,14}$ ]] || exit 64
/usr/bin/mountpoint -q /srv/clinicflow-uat || exit 65
exec /usr/bin/systemd-run --quiet --wait --pipe --collect --service-type=exec \
  --unit=clinicflow-deploy --slice=clinicflow.slice --uid=clinicflow_deploy \
  --setenv="SSH_ORIGINAL_COMMAND=$SSH_ORIGINAL_COMMAND" \
  --setenv=PATH=/opt/clinicflow-uat/node/bin:/usr/bin:/bin \
  --setenv=HOME=/srv/clinicflow-uat/app --setenv=TMPDIR=/srv/clinicflow-uat/app/tmp \
  -p RuntimeMaxSec=450 -p MemoryMax=512M -p CPUWeight=10 -p IOWeight=10 \
  /opt/clinicflow-uat/node/bin/node --max-old-space-size=256 /usr/local/lib/clinicflow/receive.mjs
